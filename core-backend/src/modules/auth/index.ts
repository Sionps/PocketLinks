import { Elysia } from "elysia";
import { jwt } from "@elysiajs/jwt";
import { AppError, type AppErrorCode } from "../../lib/errors";
import { register, login } from "./service";
import { RegisterBody, LoginBody } from "./model";

const ERROR_STATUS: Record<AppErrorCode, number> = {
  TAG_NOT_FOUND: 404,
  TAG_ALREADY_EXISTS: 409,
  LINK_NOT_FOUND: 404,
  UNAUTHORIZED_ACCESS: 403,
  INVALID_CREDENTIALS: 401,
  EMAIL_ALREADY_EXISTS: 409,
  INVALID_TOKEN: 401,
};

const ok = <T>(data: T) => ({ data, error: null });

export const authController = new Elysia({ prefix: "/auth" })
  .use(jwt({ name: "accessJwt", secret: process.env.JWT_ACCESS_SECRET!, exp: "15m" }))
  .use(jwt({ name: "refreshJwt", secret: process.env.JWT_REFRESH_SECRET!, exp: "7d" }))
  .onError(({ error, set }) => {
    if (error instanceof AppError) {
      set.status = ERROR_STATUS[error.code];
      return { data: null, error: { code: error.code, message: error.message } };
    }
  })
  .post(
    "/register",
    async ({ body, accessJwt, refreshJwt, cookie, set }) => {
      const user = await register(body.email, body.password);
      const accessToken = await accessJwt.sign({ userId: user.id });
      const refreshToken = await refreshJwt.sign({ userId: user.id });
      cookie.refreshToken.set({
        value: refreshToken,
        httpOnly: true,
        sameSite: "strict",
        path: "/",
        maxAge: 60 * 60 * 24 * 7,
      });
      set.status = 201;
      return ok({ accessToken, user });
    },
    { body: RegisterBody }
  )
  .post(
    "/login",
    async ({ body, accessJwt, refreshJwt, cookie }) => {
      const user = await login(body.email, body.password);
      const accessToken = await accessJwt.sign({ userId: user.id });
      const refreshToken = await refreshJwt.sign({ userId: user.id });
      cookie.refreshToken.set({
        value: refreshToken,
        httpOnly: true,
        sameSite: "strict",
        path: "/",
        maxAge: 60 * 60 * 24 * 7,
      });
      return ok({ accessToken, user });
    },
    { body: LoginBody }
  )
  .post("/refresh", async ({ accessJwt, refreshJwt, cookie }) => {
    const token = cookie.refreshToken.value;
    if (!token) throw new AppError("INVALID_TOKEN");

    const payload = await refreshJwt.verify(token as string);
    if (!payload || typeof payload.userId !== "string")
      throw new AppError("INVALID_TOKEN");

    const accessToken = await accessJwt.sign({ userId: payload.userId });
    return ok({ accessToken });
  })
  .post("/logout", ({ cookie }) => {
    cookie.refreshToken.remove();
    return ok(null);
  });
