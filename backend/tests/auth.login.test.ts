import request from "supertest";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { loginLimiter } from "../src/middleware/rate-limit.js";
import { hashPassword } from "../src/lib/password.js";

const {
  mockMembershipFindMany,
  mockMembershipFindUnique,
  mockSessionCreate,
  mockSessionFindFirst,
  mockSessionUpdate,
  mockUserFindUnique,
} = vi.hoisted(() => ({
  mockMembershipFindMany: vi.fn(),
  mockMembershipFindUnique: vi.fn(),
  mockSessionCreate: vi.fn(),
  mockSessionFindFirst: vi.fn(),
  mockSessionUpdate: vi.fn(),
  mockUserFindUnique: vi.fn(),
}));

vi.mock("../src/lib/prisma.js", () => ({
  prisma: {
    user: {
      findUnique: mockUserFindUnique,
    },
    businessMembership: {
      findMany: mockMembershipFindMany,
      findUnique: mockMembershipFindUnique,
    },
    session: {
      create: mockSessionCreate,
      findFirst: mockSessionFindFirst,
      update: mockSessionUpdate,
    },
  },
}));

import app from "../src/app.js";

const validInput = {
  email: "  ADA@EXAMPLE.COM  ",
  password: "correct-horse-battery",
};

const user = {
  id: "ea7f0f91-3e26-4d31-a3a7-2c9542c8d7e4",
  name: "Ada Lovelace",
  email: "ada@example.com",
};

describe("POST /api/v1/auth/login", () => {
  beforeEach(async () => {
    mockUserFindUnique.mockReset();
    mockSessionCreate.mockReset();
    mockSessionFindFirst.mockReset();
    mockSessionUpdate.mockReset();
    mockMembershipFindMany.mockReset();
    mockMembershipFindUnique.mockReset();
    mockUserFindUnique.mockResolvedValue({
      ...user,
      passwordHash: await hashPassword(validInput.password),
    });
    mockSessionCreate.mockResolvedValue({ id: "session-id" });
    mockMembershipFindMany.mockResolvedValue([]);
  });

  afterEach(() => {
    loginLimiter.resetKey("127.0.0.1");
  });

  it("logs in with a session cookie and does not return the token", async () => {
    const response = await request(app).post("/api/v1/auth/login").send(validInput);

    expect(response.status).toBe(200);
    expect(response.headers["set-cookie"]?.[0]).toContain("HttpOnly");
    expect(response.headers["set-cookie"]?.[0]).toContain("SameSite=Lax");
    expect(response.body).toEqual({
      success: true,
      message: "Logged in successfully",
      data: { user },
    });
    expect(JSON.stringify(response.body)).not.toContain("token");
    expect(mockUserFindUnique).toHaveBeenCalledWith(
      expect.objectContaining({ where: { email: "ada@example.com" } }),
    );
  });

  it("returns the same neutral error for a wrong password", async () => {
    const response = await request(app)
      .post("/api/v1/auth/login")
      .send({ ...validInput, password: "wrong-password" });

    expect(response.status).toBe(401);
    expect(response.body.message).toBe("Invalid email or password");
  });

  it("returns the same neutral error for an unknown email", async () => {
    mockUserFindUnique.mockResolvedValue(null);

    const response = await request(app).post("/api/v1/auth/login").send(validInput);

    expect(response.status).toBe(401);
    expect(response.body.message).toBe("Invalid email or password");
  });

  it.each([
    ["an invalid body", { email: "not-an-email", password: "password" }],
    ["an extra field", { ...validInput, unexpected: true }],
  ])("returns 400 for %s", async (_description, body) => {
    const response = await request(app).post("/api/v1/auth/login").send(body);

    expect(response.status).toBe(400);
    expect(response.body.message).toBe("Invalid request");
  });

  it("returns 400 for malformed JSON", async () => {
    const response = await request(app)
      .post("/api/v1/auth/login")
      .set("Content-Type", "application/json")
      .send('{ , "email": "a@b.com" }');

    expect(response.status).toBe(400);
    expect(response.body).toEqual({
      success: false,
      message: "Invalid JSON in request body",
    });
  });

  it("returns a generic 500 for an unexpected error", async () => {
    mockUserFindUnique.mockRejectedValue(new Error("Unexpected failure"));

    const response = await request(app).post("/api/v1/auth/login").send(validInput);

    expect(response.status).toBe(500);
    expect(response.body).toEqual({
      success: false,
      message: "Internal server error",
    });
  });

  it.each([
    ["one membership", [{ businessId: "business-1" }], "business-1"],
    ["no memberships", [], null],
    ["multiple memberships", [{ businessId: "business-1" }, { businessId: "business-2" }], null],
  ])("sets an active business for %s", async (_description, memberships, activeBusinessId) => {
    mockMembershipFindMany.mockResolvedValue(memberships);

    const response = await request(app).post("/api/v1/auth/login").send(validInput);

    expect(response.status).toBe(200);
    expect(mockSessionCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ activeBusinessId }),
      }),
    );
  });
});

describe("GET /api/v1/auth/me", () => {
  beforeEach(() => {
    mockUserFindUnique.mockReset();
    mockSessionCreate.mockReset();
    mockSessionFindFirst.mockReset();
    mockSessionUpdate.mockReset();
    mockMembershipFindMany.mockReset();
    mockMembershipFindUnique.mockReset();
    mockMembershipFindMany.mockResolvedValue([]);
    mockSessionUpdate.mockResolvedValue({});
  });

  it("returns 401 without a session cookie", async () => {
    const response = await request(app).get("/api/v1/auth/me");

    expect(response.status).toBe(401);
    expect(response.body.message).toBe("Authentication required");
  });

  it("returns 401 for an unknown session", async () => {
    mockSessionFindFirst.mockResolvedValue(null);

    const response = await request(app)
      .get("/api/v1/auth/me")
      .set("Cookie", "fixflow_session=unknown-session");

    expect(response.status).toBe(401);
    expect(response.body.message).toBe("Authentication required");
  });

  it("returns 401 for an expired session", async () => {
    mockSessionFindFirst.mockResolvedValue(null);

    const response = await request(app)
      .get("/api/v1/auth/me")
      .set("Cookie", "fixflow_session=expired-session");

    expect(response.status).toBe(401);
    expect(mockSessionFindFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ expiresAt: { gt: expect.any(Date) } }),
      }),
    );
  });

  it("keeps the active business null when the user has no memberships", async () => {
    mockSessionFindFirst.mockResolvedValue({
      id: "session-id",
      activeBusinessId: null,
      user,
    });

    const response = await request(app)
      .get("/api/v1/auth/me")
      .set("Cookie", "fixflow_session=valid-session");

    expect(response.status).toBe(200);
    expect(response.body.data.user).toEqual(user);
    expect(response.body.data.user).not.toHaveProperty("passwordHash");
    expect(response.body.data.business).toBeNull();
    expect(mockSessionUpdate).not.toHaveBeenCalled();
  });

  it("assigns the only membership to an unassigned session", async () => {
    mockSessionFindFirst.mockResolvedValue({
      id: "session-id",
      activeBusinessId: null,
      user,
    });
    mockMembershipFindMany.mockResolvedValue([{ businessId: "business-1" }]);
    mockMembershipFindUnique.mockResolvedValue({
      role: "OWNER",
      business: { id: "business-1", name: "Ada Repairs" },
    });

    const response = await request(app)
      .get("/api/v1/auth/me")
      .set("Cookie", "fixflow_session=valid-session");

    expect(response.status).toBe(200);
    expect(mockMembershipFindMany).toHaveBeenCalledWith({
      where: { userId: user.id },
      select: { businessId: true },
      take: 2,
    });
    expect(mockSessionUpdate).toHaveBeenCalledWith({
      where: { id: "session-id" },
      data: { activeBusinessId: "business-1" },
    });
    expect(response.body.data.business).toEqual({
      id: "business-1",
      name: "Ada Repairs",
      role: "OWNER",
    });
  });

  it("returns a business after a membership is added to an existing session", async () => {
    mockSessionFindFirst.mockResolvedValue({
      id: "session-id",
      activeBusinessId: null,
      user,
    });
    mockMembershipFindMany
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([{ businessId: "business-1" }]);
    mockMembershipFindUnique.mockResolvedValue({
      role: "OWNER",
      business: { id: "business-1", name: "Ada Repairs" },
    });

    const beforeMembership = await request(app)
      .get("/api/v1/auth/me")
      .set("Cookie", "fixflow_session=valid-session");
    const afterMembership = await request(app)
      .get("/api/v1/auth/me")
      .set("Cookie", "fixflow_session=valid-session");

    expect(beforeMembership.body.data.business).toBeNull();
    expect(afterMembership.body.data.business).toEqual({
      id: "business-1",
      name: "Ada Repairs",
      role: "OWNER",
    });
    expect(mockSessionUpdate).toHaveBeenCalledTimes(1);
  });

  it("keeps the active business null when the user has multiple memberships", async () => {
    mockSessionFindFirst.mockResolvedValue({
      id: "session-id",
      activeBusinessId: null,
      user,
    });
    mockMembershipFindMany.mockResolvedValue([
      { businessId: "business-1" },
      { businessId: "business-2" },
    ]);

    const response = await request(app)
      .get("/api/v1/auth/me")
      .set("Cookie", "fixflow_session=valid-session");

    expect(response.status).toBe(200);
    expect(response.body.data.business).toBeNull();
    expect(mockSessionUpdate).not.toHaveBeenCalled();
  });

  it("includes the active business when the membership still exists", async () => {
    mockSessionFindFirst.mockResolvedValue({
      id: "session-id",
      activeBusinessId: "business-1",
      user,
    });
    mockMembershipFindUnique.mockResolvedValue({
      role: "OWNER",
      business: { id: "business-1", name: "Ada Repairs" },
    });

    const response = await request(app)
      .get("/api/v1/auth/me")
      .set("Cookie", "fixflow_session=valid-session");

    expect(response.status).toBe(200);
    expect(response.body.data.business).toEqual({
      id: "business-1",
      name: "Ada Repairs",
      role: "OWNER",
    });
    expect(mockMembershipFindMany).not.toHaveBeenCalled();
  });
});
