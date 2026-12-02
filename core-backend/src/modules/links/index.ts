import { Elysia } from "elysia";
import { AppError, type AppErrorCode } from "../../lib/errors";
import { authMiddleware } from "../../lib/auth-middleware";
import { getLinks, getLinkById, createLink, updateLink, deleteLink } from "./service";
import { CreateLinkBody, UpdateLinkBody, LinkParams, LinkQuery } from "./model";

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

export const linkController = new Elysia({ prefix: "/links" })
  .use(authMiddleware)
  .onError(({ error, set }) => {
    if (error instanceof AppError) {
      set.status = ERROR_STATUS[error.code];
      return { data: null, error: { code: error.code, message: error.message } };
    }
  })
  .get(
    "/",
    async ({ userId, query }) => {
      const links = await getLinks(userId, {
        status: query.status,
        platform: query.platform,
      });
      return ok(links);
    },
    { query: LinkQuery }
  )
  .get(
    "/:id",
    async ({ params, userId }) => {
      const link = await getLinkById(userId, params.id);
      return ok(link);
    },
    { params: LinkParams }
  )
  .post(
    "/",
    async ({ body, userId, set }) => {
      const link = await createLink(userId, body);
      set.status = 201;
      return ok(link);
    },
    { body: CreateLinkBody }
  )
  .patch(
    "/:id",
    async ({ params, body, userId }) => {
      const link = await updateLink(params.id, userId, body);
      return ok(link);
    },
    { params: LinkParams, body: UpdateLinkBody }
  )
  .delete(
    "/:id",
    async ({ params, userId, set }) => {
      await deleteLink(params.id, userId);
      set.status = 204;
    },
    { params: LinkParams }
  );
