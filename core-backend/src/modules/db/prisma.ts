import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../../../generated/prisma/client";

const connectionString = `${process.env.DATABASE_URL}`;

const adapter = new PrismaPg({
  connectionString,
  // Neon requires TLS; the local compose Postgres has none (DATABASE_SSL=false).
  ssl: process.env.DATABASE_SSL !== "false",
});
const prisma = new PrismaClient({ adapter });

export { prisma };
