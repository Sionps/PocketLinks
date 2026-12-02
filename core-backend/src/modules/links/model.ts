import { t } from "elysia";

const PlatformEnum = t.Union([
  t.Literal("WEB"),
  t.Literal("INSTAGRAM"),
  t.Literal("FACEBOOK"),
  t.Literal("TIKTOK"),
  t.Literal("YOUTUBE"),
  t.Literal("OTHER"),
]);

const StatusEnum = t.Union([
  t.Literal("NEW"),
  t.Literal("USING"),
  t.Literal("USED"),
]);

export const CreateLinkBody = t.Object({
  url: t.String({ minLength: 1 }),
  customName: t.String({ minLength: 1 }),
  note: t.Optional(t.String()),
  platform: t.Optional(PlatformEnum),
  tags: t.Optional(t.Array(t.String())),
});

export const UpdateLinkBody = t.Object({
  url: t.Optional(t.String({ minLength: 1 })),
  customName: t.Optional(t.String({ minLength: 1 })),
  note: t.Optional(t.String()),
  platform: t.Optional(PlatformEnum),
  status: t.Optional(StatusEnum),
  usedInProject: t.Optional(t.String()),
  tags: t.Optional(t.Array(t.String())),
});

export const LinkParams = t.Object({
  id: t.String(),
});

export const LinkQuery = t.Object({
  status: t.Optional(StatusEnum),
  platform: t.Optional(PlatformEnum),
});
