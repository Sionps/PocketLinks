import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { Elysia } from "elysia";
import { prisma } from "../modules/db/prisma";
import { AppError } from "./errors";
// Vercel traces only the "default"/"import" file of these two, but Bun loads the "node"
// one, so without these lines the deployed function crashes with "Cannot find module".
import "../../node_modules/@better-auth/telemetry/dist/node.mjs";
import "../../node_modules/@better-auth/utils/dist/password.node.mjs";

// Checked here, not in server.ts: Vercel imports app.ts and never runs server.ts.
for (const key of [
  "BETTER_AUTH_SECRET",
  "BETTER_AUTH_URL",
  "GITHUB_CLIENT_ID",
  "GITHUB_CLIENT_SECRET",
]) {
  if (!process.env[key]) throw new Error(`${key} must be set`);
}

// BETTER_AUTH_URL is the FRONTEND origin: its /api/auth/* rewrite forwards the path
// unchanged to this app, so the default basePath (/api/auth) matches.
// Account linking stays on the strict defaults (no trustedProviders).
export const auth = betterAuth({
  database: prismaAdapter(prisma, { provider: "postgresql" }),
  account: { encryptOAuthTokens: true },
  socialProviders: {
    // Optional: needs both values, and NEXT_PUBLIC_GOOGLE_LOGIN=1 on the frontend.
    ...(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET
      ? {
          google: {
            clientId: process.env.GOOGLE_CLIENT_ID,
            clientSecret: process.env.GOOGLE_CLIENT_SECRET,
          },
        }
      : {}),
    github: {
      clientId: process.env.GITHUB_CLIENT_ID!,
      clientSecret: process.env.GITHUB_CLIENT_SECRET!,
    },
  },
});

export const authGuard = new Elysia({ name: "auth-guard" }).derive(
  { as: "scoped" },
  async ({ request }) => {
    const session = await auth.api.getSession({ headers: request.headers });
    if (!session) throw new AppError("INVALID_TOKEN");
    return { userId: session.user.id };
  }
);
