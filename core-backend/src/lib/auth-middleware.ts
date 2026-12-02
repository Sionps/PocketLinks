import { Elysia } from "elysia";
import { jwt } from "@elysiajs/jwt";
import { AppError } from "./errors";

export const authMiddleware = new Elysia({ name: "auth-middleware" })
  .use(
    jwt({
      name: "jwt",
      secret: process.env.JWT_ACCESS_SECRET!,
    })
  )
  .derive({ as: 'scoped' }, async ({ jwt, headers }) => {
    const authorization = headers["authorization"];
    const token =
      typeof authorization === "string" && authorization.startsWith("Bearer ")
        ? authorization.slice(7)
        : null;

    if (!token) throw new AppError("INVALID_TOKEN");

    const payload = await jwt.verify(token);
    if (!payload || typeof payload.userId !== "string")
      throw new AppError("INVALID_TOKEN");

    return { userId: payload.userId };
  });
