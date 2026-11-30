import { config } from "dotenv";
import { defineConfig, env } from "prisma/config";

// Process environment values take precedence; this only supplies local defaults.
config({ override: false });

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: {
    url: env("DATABASE_URL"),
  },
});
