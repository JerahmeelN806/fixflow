import { describe, expect, it } from "vitest";

import { hashPassword, verifyPassword } from "../src/lib/password.js";

describe("password helpers", () => {
  it("hashes and verifies an Argon2id password", async () => {
    const plain = "a-long-password";
    const hash = await hashPassword(plain);

    expect(hash).not.toBe(plain);
    expect(hash).toMatch(/^\$argon2id\$/);
    await expect(verifyPassword(hash, plain)).resolves.toBe(true);
    await expect(verifyPassword(hash, "wrong-password")).resolves.toBe(false);
  });

  it("returns false for an invalid hash", async () => {
    await expect(verifyPassword("not-a-valid-hash", "a-long-password")).resolves.toBe(false);
  });
});
