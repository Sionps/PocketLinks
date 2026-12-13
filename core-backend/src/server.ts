import "dotenv/config";
import { app } from "./app";

const port = process.env.PORT || 4000;

const server = app.listen(port);

if (server) {
  console.log(`ElysiaJS server is running on port ${port}`);
}
