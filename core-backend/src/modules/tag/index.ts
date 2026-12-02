import { Elysia } from "elysia";
import { AppError, type AppErrorCode } from "../../lib/errors";
import { authMiddleware } from "../../lib/auth-middleware";
import {
  getTags,
  getTagById,
  createTag,
  updateTag,
  deleteTag,
  addTagToLink,
  removeTagFromLink,
} from "./service";
import { CreateTagBody, UpdateTagBody, TagParams, TagLinkParams } from "./model";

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

export const tagController = new Elysia({ prefix: "/tags" })
  .use(authMiddleware)
  .onError(({ error, set }) => {
    if (error instanceof AppError) {
      set.status = ERROR_STATUS[error.code];
      return { data: null, error: { code: error.code, message: error.message } };
    }
  })
  .get("/", async ({ userId }) => {
    const tags = await getTags(userId);
    return ok(tags);
  })
  .get(
    "/:id",
    async ({ params, userId }) => {
      const tag = await getTagById(params.id, userId);
      return ok(tag);
    },
    { params: TagParams }
  )
  .post(
    "/",
    async ({ body, userId, set }) => {
      const tag = await createTag(userId, body.name);
      set.status = 201;
      return ok(tag);
    },
    { body: CreateTagBody }
  )
  .patch(
    "/:id",
    async ({ params, body, userId }) => {
      const tag = await updateTag(params.id, userId, body.name);
      return ok(tag);
    },
    { params: TagParams, body: UpdateTagBody }
  )
  .delete(
    "/:id",
    async ({ params, userId, set }) => {
      await deleteTag(params.id, userId);
      set.status = 204;
    },
    { params: TagParams }
  )
  .post(
    "/:id/links/:linkId",
    async ({ params, userId, set }) => {
      await addTagToLink(params.linkId, params.id, userId);
      set.status = 204;
    },
    { params: TagLinkParams }
  )
  .delete(
    "/:id/links/:linkId",
    async ({ params, userId, set }) => {
      await removeTagFromLink(params.linkId, params.id, userId);
      set.status = 204;
    },
    { params: TagLinkParams }
  );
