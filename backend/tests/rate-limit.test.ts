import express from "express";
import request from "supertest";
import { describe, expect, it } from "vitest";

import { createRateLimiter } from "../src/middleware/rate-limit.js";

describe("createRateLimiter", () => {
  it("returns a standard 429 response after the configured limit", async () => {
    const testApp = express();
    testApp.use(
      createRateLimiter({
        windowMs: 60_000,
        max: 2,
        message: "Too many test requests",
      }),
    );
    testApp.get("/", (_req, res) => {
      res.status(200).json({ success: true });
    });

    await request(testApp).get("/").expect(200);
    await request(testApp).get("/").expect(200);
    const response = await request(testApp).get("/");

    expect(response.status).toBe(429);
    expect(response.body).toEqual({
      success: false,
      message: "Too many test requests",
    });
    expect(response.headers["retry-after"] ?? response.headers.ratelimit).toBeDefined();
  });
});
