import { describe, expect, it } from "vitest";

import { generateSessionToken, hashSessionToken } from "../src/lib/session-token.js";

describe("session token helpers", () => {
  it("generates different random tokens", () => {
    expect(generateSessionToken()).not.toBe(generateSessionToken());
  });

  it("hashes tokens deterministically without returning the token", () => {
    const token = generateSessionToken();

    expect(hashSessionToken(token)).toBe(hashSessionToken(token));
    expect(hashSessionToken(token)).not.toBe(token);
  });
});
