import { t } from "elysia";

export const CreateTagBody = t.Object({
  name: t.String({ minLength: 1, maxLength: 50 }),
});

export const UpdateTagBody = t.Object({
  name: t.String({ minLength: 1, maxLength: 50 }),
});

export const TagParams = t.Object({
  id: t.String(),
});

export const TagLinkParams = t.Object({
  id: t.String(),
  linkId: t.String(),
});
