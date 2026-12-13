import { Elysia } from "elysia";
import { cors } from "@elysiajs/cors";
import { auth } from "./lib/auth";
import { tagController } from "./modules/tag";
import { linkController } from "./modules/links";

export const app = new Elysia()
  .use(cors({
    origin: ["http://localhost:3000", "https://pocketlinks.vercel.app"],
    credentials: true,
    allowedHeaders: ["Content-Type", "Authorization"],
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  }))
  .get("/", () => "Hello World")
  .mount(auth.handler)
  .use(tagController)
  .use(linkController);

// Vercel picks src/app.ts as the Elysia entrypoint and needs a default export.
export default app;
