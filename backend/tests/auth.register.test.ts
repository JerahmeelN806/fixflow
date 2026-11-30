import request from "supertest";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { registerLimiter } from "../src/middleware/rate-limit.js";

const { mockUserCreate } = vi.hoisted(() => ({
  mockUserCreate: vi.fn(),
}));

vi.mock("../src/lib/prisma.js", () => ({
  prisma: {
    user: {
      create: mockUserCreate,
    },
  },
}));

import app from "../src/app.js";

const validInput = {
  name: "Ada Lovelace",
  email: "  ADA@EXAMPLE.COM  ",
  password: "correct-horse-battery",
};

describe("POST /api/v1/auth/register", () => {
  beforeEach(() => {
    mockUserCreate.mockReset();
    mockUserCreate.mockResolvedValue({
      id: "ea7f0f91-3e26-4d31-a3a7-2c9542c8d7e4",
      name: "Ada Lovelace",
      email: "ada@example.com",
      createdAt: new Date("2026-11-27T00:00:00.000Z"),
    });
  });

  afterEach(() => {
    registerLimiter.resetKey("127.0.0.1");
  });

  it("creates a user without returning a password hash", async () => {
    const response = await request(app).post("/api/v1/auth/register").send(validInput);

    expect(response.status).toBe(201);
    expect(response.body).toMatchObject({
      success: true,
      message: "Account created successfully",
      data: {
        name: "Ada Lovelace",
        email: "ada@example.com",
      },
    });
    expect(response.body.data).not.toHaveProperty("passwordHash");
    expect(mockUserCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          name: "Ada Lovelace",
          email: "ada@example.com",
        }),
      }),
    );
  });

  it.each([
    ["an invalid email", { ...validInput, email: "not-an-email" }],
    ["a short password", { ...validInput, password: "too-short" }],
    ["missing fields", { email: validInput.email }],
    ["an unknown field", { ...validInput, unexpected: true }],
  ])("returns 400 for %s", async (_description, body) => {
    const response = await request(app).post("/api/v1/auth/register").send(body);

    expect(response.status).toBe(400);
    expect(response.body).toMatchObject({
      success: false,
      message: "Invalid request",
    });
    expect(mockUserCreate).not.toHaveBeenCalled();
  });

  it("returns a neutral error for a duplicate email", async () => {
    mockUserCreate.mockRejectedValue({ code: "P2002" });

    const response = await request(app).post("/api/v1/auth/register").send(validInput);

    expect(response.status).toBe(409);
    expect(response.body).toEqual({
      success: false,
      message: "Unable to create an account with these details",
      errors: [],
    });
  });
});
