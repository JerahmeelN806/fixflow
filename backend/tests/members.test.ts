import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";

const m = vi.hoisted(() => ({
  sessionFindFirst: vi.fn(), membershipFindUnique: vi.fn(), membershipFindFirst: vi.fn(), membershipFindMany: vi.fn(), membershipCount: vi.fn(),
  membershipCreate: vi.fn(), membershipUpdate: vi.fn(), membershipDelete: vi.fn(), userFindUnique: vi.fn(), sessionUpdateMany: vi.fn(), auditCreate: vi.fn(), transaction: vi.fn(),
}));

vi.mock("../src/lib/prisma.js", () => ({ prisma: {
  session: { findFirst: m.sessionFindFirst, updateMany: m.sessionUpdateMany },
  user: { findUnique: m.userFindUnique },
  businessMembership: { findUnique: m.membershipFindUnique, findFirst: m.membershipFindFirst, findMany: m.membershipFindMany, count: m.membershipCount },
  $transaction: m.transaction,
} }));

import app from "../src/app.js";
import { canManageRole } from "../src/modules/members/members.service.js";
import { recordAudit } from "../src/lib/audit.js";

const businessId = "11111111-1111-4111-8111-111111111111";
const otherBusinessId = "22222222-2222-4222-8222-222222222222";
const memberId = "33333333-3333-4333-8333-333333333333";
const user = { id: "44444444-4444-4444-8444-444444444444", name: "Ada", email: "ada@example.com" };
const target = { id: "55555555-5555-4555-8555-555555555555", name: "Lin", email: "lin@example.com" };

const signedInAs = (role: string) => {
  m.sessionFindFirst.mockResolvedValue({ id: "session-1", activeBusinessId: businessId, user });
  m.membershipFindUnique.mockResolvedValueOnce({ role });
};

describe("canManageRole", () => {
  it.each([
    ["OWNER", "OWNER", false], ["OWNER", "MANAGER", true], ["OWNER", "RECEPTIONIST", true], ["OWNER", "TECHNICIAN", true],
    ["MANAGER", "OWNER", false], ["MANAGER", "MANAGER", false], ["MANAGER", "RECEPTIONIST", true], ["MANAGER", "TECHNICIAN", true],
    ["RECEPTIONIST", "OWNER", false], ["RECEPTIONIST", "MANAGER", false], ["RECEPTIONIST", "RECEPTIONIST", false], ["RECEPTIONIST", "TECHNICIAN", false],
    ["TECHNICIAN", "OWNER", false], ["TECHNICIAN", "MANAGER", false], ["TECHNICIAN", "RECEPTIONIST", false], ["TECHNICIAN", "TECHNICIAN", false],
  ])("%s managing %s is %s", (actor, targetRole, expected) => {
    expect(canManageRole(actor as never, targetRole as never)).toBe(expected);
  });
});

describe("recordAudit", () => {
  it("removes sensitive metadata fields", async () => {
    const auditCreate = vi.fn().mockResolvedValue({});
    await recordAudit({ auditLog: { create: auditCreate } } as never, {
      action: "member.invited", entityType: "business_membership",
      metadata: { targetUserId: target.id, password: "secret", nested: { token: "secret", role: "TECHNICIAN" } },
    });
    expect(auditCreate).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({ metadata: { targetUserId: target.id, nested: { role: "TECHNICIAN" } } }),
    }));
  });
});

describe("members routes", () => {
  beforeEach(() => {
    Object.values(m).forEach((mock) => mock.mockReset());
    m.transaction.mockImplementation(async (callback) => callback({
      businessMembership: { create: m.membershipCreate, update: m.membershipUpdate, delete: m.membershipDelete },
      session: { updateMany: m.sessionUpdateMany }, auditLog: { create: m.auditCreate },
    }));
  });

  it.each(["RECEPTIONIST", "TECHNICIAN"])("forbids %s on every member route", async (role) => {
    signedInAs(role);
    expect((await request(app).get("/api/v1/members").set("Cookie", "fixflow_session=t")).status).toBe(403);
    signedInAs(role);
    expect((await request(app).post("/api/v1/members/invite").set("Cookie", "fixflow_session=t").send({ email: target.email, role: "TECHNICIAN" })).status).toBe(403);
    signedInAs(role);
    expect((await request(app).patch(`/api/v1/members/${memberId}`).set("Cookie", "fixflow_session=t").send({ role: "TECHNICIAN" })).status).toBe(403);
    signedInAs(role);
    expect((await request(app).delete(`/api/v1/members/${memberId}`).set("Cookie", "fixflow_session=t")).status).toBe(403);
  });

  it("lists paginated safe member data for a manager", async () => {
    signedInAs("MANAGER");
    m.membershipFindMany.mockResolvedValue([{ id: memberId, role: "TECHNICIAN", createdAt: new Date(), user: target }]);
    m.membershipCount.mockResolvedValue(1);
    const response = await request(app).get("/api/v1/members?page=2&limit=5").set("Cookie", "fixflow_session=t");
    expect(response.status).toBe(200);
    expect(response.body.data).toMatchObject({ page: 2, limit: 5, total: 1 });
    expect(response.body.data.items[0].user.passwordHash).toBeUndefined();
    expect(m.membershipFindMany).toHaveBeenCalledWith(expect.objectContaining({ where: { businessId }, skip: 5, take: 5 }));
    expect(m.membershipFindMany).toHaveBeenCalledWith(expect.objectContaining({ select: expect.objectContaining({ user: { select: { id: true, name: true, email: true } } }) }));
  });

  it("handles invite validation, lookup outcomes, authorization, and transaction audit", async () => {
    signedInAs("OWNER");
    expect((await request(app).post("/api/v1/members/invite").set("Cookie", "fixflow_session=t").send({ email: target.email, role: "OWNER" })).status).toBe(400);
    signedInAs("OWNER");
    expect((await request(app).post("/api/v1/members/invite").set("Cookie", "fixflow_session=t").send({ email: target.email, role: "TECHNICIAN", extra: true })).status).toBe(400);
    signedInAs("OWNER"); m.userFindUnique.mockResolvedValue(null);
    expect((await request(app).post("/api/v1/members/invite").set("Cookie", "fixflow_session=t").send({ email: target.email, role: "TECHNICIAN" })).status).toBe(404);
    signedInAs("MANAGER");
    expect((await request(app).post("/api/v1/members/invite").set("Cookie", "fixflow_session=t").send({ email: target.email, role: "MANAGER" })).status).toBe(403);
    signedInAs("OWNER"); m.userFindUnique.mockResolvedValue(target); m.membershipFindUnique.mockResolvedValueOnce({ id: "already" });
    expect((await request(app).post("/api/v1/members/invite").set("Cookie", "fixflow_session=t").send({ email: target.email, role: "TECHNICIAN" })).status).toBe(409);
    signedInAs("OWNER"); m.userFindUnique.mockResolvedValue(target); m.membershipFindUnique.mockResolvedValueOnce(null);
    m.membershipCreate.mockResolvedValue({ id: memberId, role: "TECHNICIAN", createdAt: new Date(), user: target });
    expect((await request(app).post("/api/v1/members/invite").set("Cookie", "fixflow_session=t").send({ email: target.email, role: "TECHNICIAN" })).status).toBe(201);
    expect(m.transaction).toHaveBeenCalled(); expect(m.auditCreate).toHaveBeenCalledWith(expect.objectContaining({ data: expect.objectContaining({ action: "member.invited" }) }));
  });

  it("scopes updates and blocks self or owner changes", async () => {
    signedInAs("OWNER"); m.membershipFindFirst.mockResolvedValue({ id: memberId, userId: user.id, role: "MANAGER" });
    expect((await request(app).patch(`/api/v1/members/${memberId}`).set("Cookie", "fixflow_session=t").send({ role: "TECHNICIAN" })).status).toBe(403);
    signedInAs("OWNER"); m.membershipFindFirst.mockResolvedValue({ id: memberId, userId: target.id, role: "OWNER" });
    expect((await request(app).patch(`/api/v1/members/${memberId}`).set("Cookie", "fixflow_session=t").send({ role: "TECHNICIAN" })).status).toBe(403);
    signedInAs("OWNER"); m.membershipFindFirst.mockResolvedValue(null);
    expect((await request(app).patch(`/api/v1/members/${memberId}?businessId=${otherBusinessId}`).set("Cookie", "fixflow_session=t").set("X-Business-Id", otherBusinessId).send({ role: "TECHNICIAN" })).status).toBe(404);
    expect(m.membershipUpdate).not.toHaveBeenCalled();
  });

  it("deletes in one transaction, clears matching sessions, and audits", async () => {
    signedInAs("OWNER"); m.membershipFindFirst.mockResolvedValue({ id: memberId, userId: target.id, role: "TECHNICIAN" });
    const response = await request(app).delete(`/api/v1/members/${memberId}`).set("Cookie", "fixflow_session=t");
    expect(response.status).toBe(200); expect(m.membershipDelete).toHaveBeenCalledWith({ where: { id: memberId } });
    expect(m.sessionUpdateMany).toHaveBeenCalledWith({ where: { userId: target.id, activeBusinessId: businessId }, data: { activeBusinessId: null } });
    expect(m.auditCreate).toHaveBeenCalledWith(expect.objectContaining({ data: expect.objectContaining({ action: "member.removed" }) }));
  });
});
