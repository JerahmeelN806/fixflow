import { z } from "zod";

const parseOrigins = (value: string) =>
  value
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);

const emptyAsUnset = (value: unknown) =>
  typeof value === "string" && value.trim() === "" ? undefined : value;

const envSchema = z.object({
  NODE_ENV: z.preprocess(emptyAsUnset, z.enum(["development", "test", "production"]).default("development")),
  PORT: z.preprocess(emptyAsUnset, z.coerce.number().int().positive().default(4000)),
  LOG_LEVEL: z.preprocess(emptyAsUnset, z.string().min(1).default("info")),
  SESSION_TTL_DAYS: z.preprocess(emptyAsUnset, z.coerce.number().positive().default(7)),
  ALLOWED_ORIGINS: z.preprocess(emptyAsUnset, z.string().optional()),
  TRUST_PROXY: z.preprocess(emptyAsUnset, z.coerce.number().int().nonnegative().default(0)),
  DATABASE_URL: z.preprocess(emptyAsUnset, z.string().min(1).optional()),
}).superRefine((value, context) => {
  if (value.NODE_ENV !== "production") return;

  if (!value.DATABASE_URL) {
    context.addIssue({ code: "custom", path: ["DATABASE_URL"], message: "is required in production" });
  }

  const origins = value.ALLOWED_ORIGINS ? parseOrigins(value.ALLOWED_ORIGINS) : [];
  if (!origins.length) {
    context.addIssue({ code: "custom", path: ["ALLOWED_ORIGINS"], message: "is required in production" });
    return;
  }

  for (const origin of origins) {
    try {
      const parsed = new URL(origin);
      if (parsed.protocol !== "https:" || parsed.hostname.toLowerCase().includes("localhost") || origin.endsWith("/")) {
        throw new Error("invalid production origin");
      }
    } catch {
      context.addIssue({
        code: "custom",
        path: ["ALLOWED_ORIGINS"],
        message: "must contain comma-separated https origins without localhost or trailing slashes",
      });
      break;
    }
  }
});

const parsedEnv = envSchema.safeParse(process.env);

if (!parsedEnv.success) {
  console.error("Invalid environment configuration:");
  console.error(parsedEnv.error.issues.map((issue) => `${issue.path.join(".")}: ${issue.message}`));
  process.exit(1);
}

export const env = {
  ...parsedEnv.data,
  DATABASE_URL: parsedEnv.data.DATABASE_URL ?? "",
  ALLOWED_ORIGINS: parseOrigins(parsedEnv.data.ALLOWED_ORIGINS ?? "http://localhost:5173"),
};
