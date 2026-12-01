import { config } from "dotenv";
import { defineConfig } from "prisma/config";

// Process environment values take precedence; this only supplies local defaults.
config({ override: false });

const directUrl = process.env.DIRECT_URL;
if (directUrl) {
  let host: string;
  try {
    host = new URL(directUrl).hostname;
  } catch {
    throw new Error("DIRECT_URL must be a valid PostgreSQL connection URL.");
  }
  if (host.includes("-pooler.")) {
    throw new Error("DIRECT_URL must point to an unpooled endpoint.");
  }
}

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: {
    url: directUrl,
  },
});
