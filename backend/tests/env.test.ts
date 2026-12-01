import { afterEach, expect, it, vi } from "vitest";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

it("uses the local origin when ALLOWED_ORIGINS is empty in development", async () => {
  vi.stubEnv("NODE_ENV", "development");
  vi.stubEnv("ALLOWED_ORIGINS", "");

  const { env } = await import("../src/lib/env.js");
  expect(env.ALLOWED_ORIGINS).toEqual(["http://localhost:5173"]);
});
