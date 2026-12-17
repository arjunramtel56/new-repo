import "dotenv/config";
import { defineConfig } from "prisma/config";

// Read the URL only when a command needs a database (migrate, seed, studio).
// `prisma generate` and `next build` must work without a live database.
export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  datasource: {
    url: process.env.DATABASE_URL ?? "",
  },
});
