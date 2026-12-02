// Vercel entrypoint: Vercel detects an Elysia default export in src/index.ts.
// Local dev still uses src/server.ts (app.listen).
import { app } from "./app";

export default app;
