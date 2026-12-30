import "dotenv/config";
import { defineConfig } from "prisma/config";

// I tell the Prisma CLI where to find the schema and migration files.
export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  // I use the direct Neon URL for migrations. The running server uses DATABASE_URL.
  datasource: {
    url: process.env.DIRECT_URL,
  },
});
