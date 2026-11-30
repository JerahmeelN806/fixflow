import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { hashSessionToken } from "../src/lib/session-token.js";

const { mockSessionDeleteMany } = vi.hoisted(() => ({
  mockSessionDeleteMany: vi.fn(),
}));

vi.mock("../src/lib/prisma.js", () => ({
  prisma: {
    session: {
      deleteMany: mockSessionDeleteMany,
    },
  },
}));

import app from "../src/app.js";

describe("POST /api/v1/auth/logout", () => {
  beforeEach(() => {
    mockSessionDeleteMany.mockReset();
    mockSessionDeleteMany.mockResolvedValue({ count: 1 });
  });

  it("deletes the hashed session and clears the cookie", async () => {
    const sessionToken = "session-token-for-test";

    const response = await request(app)
      .post("/api/v1/auth/logout")
      .set("Cookie", `fixflow_session=${sessionToken}`);

    expect(response.status).toBe(200);
    expect(mockSessionDeleteMany).toHaveBeenCalledWith({
      where: { tokenHash: hashSessionToken(sessionToken) },
    });
    expect(response.headers["set-cookie"]?.[0]).toContain("fixflow_session=;");
    expect(response.headers["set-cookie"]?.[0]).toContain("HttpOnly");
    expect(response.headers["set-cookie"]?.[0]).toContain("SameSite=Lax");
    expect(JSON.stringify(response.body)).not.toContain(sessionToken);
  });

  it("succeeds and clears the cookie when no session cookie is present", async () => {
    const response = await request(app).post("/api/v1/auth/logout");

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      success: true,
      message: "Logged out successfully",
    });
    expect(mockSessionDeleteMany).not.toHaveBeenCalled();
    expect(response.headers["set-cookie"]?.[0]).toContain("fixflow_session=;");
  });
});
