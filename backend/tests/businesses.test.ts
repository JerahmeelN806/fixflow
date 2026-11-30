import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  mockBusinessCreate,
  mockBusinessFindUnique,
  mockBusinessUpdate,
  mockAuditLogCreate,
  mockMembershipCreate,
  mockMembershipFindMany,
  mockMembershipFindUnique,
  mockSessionFindFirst,
  mockSessionUpdate,
  mockTransaction,
} = vi.hoisted(() => ({
  mockBusinessCreate: vi.fn(),
  mockBusinessFindUnique: vi.fn(),
  mockBusinessUpdate: vi.fn(),
  mockAuditLogCreate: vi.fn(),
  mockMembershipCreate: vi.fn(),
  mockMembershipFindMany: vi.fn(),
  mockMembershipFindUnique: vi.fn(),
  mockSessionFindFirst: vi.fn(),
  mockSessionUpdate: vi.fn(),
  mockTransaction: vi.fn(),
}));

vi.mock("../src/lib/prisma.js", () => ({
  prisma: {
    session: {
      findFirst: mockSessionFindFirst,
    },
    businessMembership: {
      findMany: mockMembershipFindMany,
      findUnique: mockMembershipFindUnique,
    },
    business: {
      findUnique: mockBusinessFindUnique,
      update: mockBusinessUpdate,
    },
    $transaction: mockTransaction,
  },
}));

import app from "../src/app.js";

const user = {
  id: "user-1",
  name: "Ada Lovelace",
  email: "ada@example.com",
};

const business = {
  id: "business-from-session",
  name: "Ada Repairs",
  phone: "123456789",
  address: "1 Repair Street",
  createdAt: new Date("2026-11-28T00:00:00.000Z"),
};

const setSession = (activeBusinessId: string | null) => {
  mockSessionFindFirst.mockResolvedValue({
    id: "session-1",
    activeBusinessId,
    user,
  });
};

const setMembership = (role: string | null) => {
  mockMembershipFindUnique.mockResolvedValue(role ? { role } : null);
};

describe("businesses", () => {
  beforeEach(() => {
    mockBusinessCreate.mockReset();
    mockBusinessFindUnique.mockReset();
    mockBusinessUpdate.mockReset();
    mockAuditLogCreate.mockReset();
    mockMembershipCreate.mockReset();
    mockMembershipFindMany.mockReset();
    mockMembershipFindUnique.mockReset();
    mockSessionFindFirst.mockReset();
    mockSessionUpdate.mockReset();
    mockTransaction.mockReset();

    mockTransaction.mockImplementation(async (callback) =>
      callback({
        business: { create: mockBusinessCreate, update: mockBusinessUpdate },
        businessMembership: { create: mockMembershipCreate },
        session: { update: mockSessionUpdate },
        auditLog: { create: mockAuditLogCreate },
      }),
    );
    mockBusinessCreate.mockResolvedValue(business);
    mockMembershipCreate.mockResolvedValue({});
    mockMembershipFindMany.mockResolvedValue([]);
    mockSessionUpdate.mockResolvedValue({});
    mockBusinessFindUnique.mockResolvedValue(business);
    mockBusinessUpdate.mockResolvedValue({ ...business, name: "Updated Repairs" });
    mockAuditLogCreate.mockResolvedValue({});
  });

  it("requires authentication to create a business", async () => {
    const response = await request(app).post("/api/v1/businesses").send({ name: "Ada Repairs" });

    expect(response.status).toBe(401);
  });

  it("creates a business, owner membership, and active session business in one transaction", async () => {
    setSession(null);

    const response = await request(app)
      .post("/api/v1/businesses")
      .set("Cookie", "fixflow_session=session-token")
      .send({ name: "Ada Repairs", phone: "123456789", address: "1 Repair Street" });

    expect(response.status).toBe(201);
    expect(response.body.data.role).toBe("OWNER");
    expect(mockTransaction).toHaveBeenCalledOnce();
    expect(mockMembershipCreate).toHaveBeenCalledWith({
      data: {
        userId: user.id,
        businessId: business.id,
        role: "OWNER",
      },
    });
    expect(mockSessionUpdate).toHaveBeenCalledWith({
      where: { id: "session-1" },
      data: { activeBusinessId: business.id },
    });
  });

  it.each([
    ["an unknown field", { name: "Ada Repairs", role: "OWNER" }],
    ["an invalid name", { name: "A" }],
  ])("returns 400 for %s", async (_description, body) => {
    setSession(null);

    const response = await request(app)
      .post("/api/v1/businesses")
      .set("Cookie", "fixflow_session=session-token")
      .send(body);

    expect(response.status).toBe(400);
    expect(mockTransaction).not.toHaveBeenCalled();
  });

  it("rejects tenant routes when the session has no active business", async () => {
    setSession(null);

    const response = await request(app)
      .get("/api/v1/businesses/current")
      .set("Cookie", "fixflow_session=session-token");

    expect(response.status).toBe(403);
    expect(response.body.message).toBe("No active business");
  });

  it("rejects tenant routes when the user has no membership", async () => {
    setSession(business.id);
    setMembership(null);

    const response = await request(app)
      .get("/api/v1/businesses/current")
      .set("Cookie", "fixflow_session=session-token");

    expect(response.status).toBe(403);
    expect(response.body.message).toBe("No access to this business");
  });

  it("uses only the session active business despite client-supplied business IDs", async () => {
    setSession(business.id);
    setMembership("OWNER");

    const response = await request(app)
      .get("/api/v1/businesses/current?businessId=client-business")
      .set("Cookie", "fixflow_session=session-token")
      .set("X-Business-Id", "client-business")
      .send({ businessId: "client-business" });

    expect(response.status).toBe(200);
    expect(response.body.data.id).toBe(business.id);
    expect(mockBusinessFindUnique).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: business.id } }),
    );
  });

  it("allows an owner to update the current business", async () => {
    setSession(business.id);
    setMembership("OWNER");

    const response = await request(app)
      .patch("/api/v1/businesses/current")
      .set("Cookie", "fixflow_session=session-token")
      .send({ name: "Updated Repairs" });

    expect(response.status).toBe(200);
    expect(mockBusinessUpdate).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: business.id } }),
    );
  });

  it.each(["MANAGER", "RECEPTIONIST", "TECHNICIAN"]) (
    "forbids %s from updating and does not call Prisma update",
    async (role) => {
      setSession(business.id);
      setMembership(role);

      const response = await request(app)
        .patch("/api/v1/businesses/current")
        .set("Cookie", "fixflow_session=session-token")
        .send({ name: "Updated Repairs" });

      expect(response.status).toBe(403);
      expect(mockBusinessUpdate).not.toHaveBeenCalled();
    },
  );

  it("rejects an empty business update", async () => {
    setSession(business.id);
    setMembership("OWNER");

    const response = await request(app)
      .patch("/api/v1/businesses/current")
      .set("Cookie", "fixflow_session=session-token")
      .send({});

    expect(response.status).toBe(400);
    expect(mockBusinessUpdate).not.toHaveBeenCalled();
  });
});
