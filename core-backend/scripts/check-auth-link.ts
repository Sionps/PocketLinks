// Checks account linking and route protection. Needs a migrated, throwaway LOCAL database:
//   DATABASE_URL=postgresql://... DATABASE_SSL=false bun scripts/check-auth-link.ts
import assert from "node:assert/strict";

const host = new URL(process.env.DATABASE_URL ?? "").hostname;
assert(["localhost", "127.0.0.1"].includes(host), "refusing to run against a non-local database");

// Dummy credentials: nothing here talks to Google or GitHub.
process.env.BETTER_AUTH_SECRET ??= "check-only-secret-0123456789-abcdefghij";
process.env.BETTER_AUTH_URL ??= "http://localhost:3000";
for (const p of ["GOOGLE", "GITHUB"]) {
  process.env[`${p}_CLIENT_ID`] ??= "dummy";
  process.env[`${p}_CLIENT_SECRET`] ??= "dummy";
}

const { app } = await import("../src/app");
const { auth } = await import("../src/lib/auth");
const { prisma } = await import("../src/modules/db/prisma");
const { handleOAuthUserInfo } = await import("better-auth/oauth2");
const { makeSignature } = await import("better-auth/crypto");

const run = Date.now();
const makeUser = (name: string, emailVerified: boolean) =>
  prisma.user.create({
    data: {
      id: `${name}-${run}`,
      email: `${name}-${run}@example.test`,
      emailVerified,
      links: { create: { url: "https://example.test", customName: name } },
    },
  });

const ctx = await auth.$context;
const signIn = (providerId: string, email: string, emailVerified: boolean) =>
  handleOAuthUserInfo({ context: ctx } as any, {
    userInfo: { id: `${providerId}-${email}`, email, emailVerified, name: "Check" },
    account: { providerId, accountId: `${providerId}-${email}` },
    callbackURL: "/app",
  });

const migrated = await makeUser("migrated", true); // what the migration leaves behind
const unverified = await makeUser("unverified", false);

try {
  const linked = await signIn("google", migrated.email.toUpperCase(), true);
  assert.equal(linked.data?.user.id, migrated.id, "verified email must reach the old account");

  assert.equal((await signIn("github", migrated.email, false)).error, "account not linked",
    "an unverified provider email must not link");
  assert.equal((await signIn("google", unverified.email, true)).error, "account not linked",
    "an unverified local account must not be linked");

  const { token } = linked.data!.session;
  const signed = encodeURIComponent(`${token}.${await makeSignature(token, ctx.secret)}`);
  const cookie = `${ctx.authCookies.sessionToken.name}=${signed}`;
  const get = (path: string, headers?: Record<string, string>) =>
    app.handle(new Request(`http://localhost${path}`, { headers }));

  const res = await get("/links", { cookie });
  assert.equal(res.status, 200);
  const { data } = (await res.json()) as { data: { customName: string }[] };
  assert.deepEqual(data.map((l) => l.customName), ["migrated"], "only the user's own links");

  for (const path of ["/links", "/tags"]) {
    assert.equal((await get(path)).status, 401, `${path} without a session`);
  }
  console.log("ok");
} finally {
  await prisma.user.deleteMany({ where: { id: { in: [migrated.id, unverified.id] } } });
  await prisma.$disconnect();
}
