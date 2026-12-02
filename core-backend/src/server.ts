import "dotenv/config";
import { app } from "./app";

if (!process.env.JWT_ACCESS_SECRET || !process.env.JWT_REFRESH_SECRET) {
  throw new Error("JWT_ACCESS_SECRET and JWT_REFRESH_SECRET must be set");
}

const port = process.env.PORT || 4000;

const server = app.listen(port);

if (server) {
  console.log(`ElysiaJS server is running on port ${port}`);
}
