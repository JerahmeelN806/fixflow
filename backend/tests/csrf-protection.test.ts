import request from "supertest";
import { describe, expect, it, vi } from "vitest";

vi.mock("../src/lib/prisma.js", () => ({
  prisma: {
    user: { findUnique: vi.fn() },
    session: { create: vi.fn(), findFirst: vi.fn(), deleteMany: vi.fn() },
  },
}));

import app from "../src/app.js";

describe("CSRF protection", () => {
  it("rejects a POST with an unallowed Origin", async () => {
    const response = await request(app)
      .post("/api/v1/auth/login")
      .set("Origin", "http://evil.example")
      .send({});

    expect(response.status).toBe(403);
    expect(response.body.message).toBe("Forbidden");
  });

  it("allows a POST with an allowed Origin", async () => {
    const response = await request(app)
      .post("/api/v1/auth/login")
      .set("Origin", "http://localhost:5173")
      .send({});

    expect(response.status).toBe(400);
    expect(response.body.message).toBe("Invalid request");
  });

  it("allows a POST without an Origin", async () => {
    const response = await request(app).post("/api/v1/auth/login").send({});

    expect(response.status).toBe(400);
    expect(response.body.message).toBe("Invalid request");
  });

  it("allows a GET with an unallowed Origin", async () => {
    const response = await request(app)
      .get("/api/v1/health")
      .set("Origin", "http://evil.example");

    expect(response.status).toBe(200);
  });

  it("rejects a request body that is not JSON", async () => {
    const response = await request(app)
      .post("/api/v1/auth/login")
      .set("Content-Type", "text/plain")
      .send("email=test@example.com");

    expect(response.status).toBe(415);
    expect(response.body.message).toBe("Content-Type must be application/json");
  });
});
