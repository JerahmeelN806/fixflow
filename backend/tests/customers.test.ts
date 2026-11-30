import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";

const m = vi.hoisted(() => ({ sessionFindFirst: vi.fn(), membershipFindMany: vi.fn(), membershipFindUnique: vi.fn(), customerFindFirst: vi.fn(), customerFindMany: vi.fn(), customerCount: vi.fn(), customerCreate: vi.fn(), customerUpdateMany: vi.fn(), customerFindFirstOrThrow: vi.fn(), auditCreate: vi.fn(), transaction: vi.fn() }));
vi.mock("../src/lib/prisma.js", () => ({ prisma: {
  session: { findFirst: m.sessionFindFirst }, businessMembership: { findMany: m.membershipFindMany, findUnique: m.membershipFindUnique },
  customer: { findFirst: m.customerFindFirst, findMany: m.customerFindMany, count: m.customerCount }, $transaction: m.transaction,
} }));
import app from "../src/app.js";

const businessId = "11111111-1111-4111-8111-111111111111";
const customerId = "22222222-2222-4222-8222-222222222222";
const user = { id: "33333333-3333-4333-8333-333333333333", name: "Ada", email: "ada@example.com" };
const customer = { id: customerId, fullName: "Lin Tan", phone: "+2348012345678", email: null, address: null, notes: null, createdAt: new Date(), updatedAt: new Date() };
const signedIn = (role: string, activeBusinessId: string | null = businessId) => { m.sessionFindFirst.mockResolvedValue({ id: "session", activeBusinessId, user }); if (activeBusinessId) m.membershipFindUnique.mockResolvedValueOnce({ role }); };

describe("customers", () => {
  beforeEach(() => {
    Object.values(m).forEach((mock) => mock.mockReset());
    m.membershipFindMany.mockResolvedValue([]);
    m.transaction.mockImplementation(async (callback) => callback({ customer: { create: m.customerCreate, updateMany: m.customerUpdateMany, findFirstOrThrow: m.customerFindFirstOrThrow }, auditLog: { create: m.auditCreate } }));
  });
  it("requires authentication and an active business", async () => {
    expect((await request(app).get("/api/v1/customers")).status).toBe(401);
    signedIn("OWNER", null);
    expect((await request(app).get("/api/v1/customers").set("Cookie", "fixflow_session=t")).status).toBe(403);
  });
  it("enforces customer permissions", async () => {
    signedIn("TECHNICIAN"); m.customerFindMany.mockResolvedValue([]); m.customerCount.mockResolvedValue(0);
    expect((await request(app).get("/api/v1/customers").set("Cookie", "fixflow_session=t")).status).toBe(200);
    signedIn("TECHNICIAN"); expect((await request(app).post("/api/v1/customers").set("Cookie", "fixflow_session=t").send({ fullName: "Lin Tan", phone: "08012345678" })).status).toBe(403);
    signedIn("RECEPTIONIST"); expect((await request(app).delete(`/api/v1/customers/${customerId}`).set("Cookie", "fixflow_session=t")).status).toBe(403);
  });
  it("lists only active session-business customers with pagination and valid sorting", async () => {
    signedIn("TECHNICIAN"); m.customerFindMany.mockResolvedValue([customer]); m.customerCount.mockResolvedValue(1);
    const response = await request(app).get("/api/v1/customers?search=lin&sortBy=fullName&order=asc&page=2&limit=5&businessId=wrong").set("Cookie", "fixflow_session=t").set("X-Business-Id", "wrong");
    expect(response.status).toBe(200); expect(response.body.data.meta).toEqual({ page: 2, limit: 5, total: 1, totalPages: 1 });
    expect(m.customerFindMany).toHaveBeenCalledWith(expect.objectContaining({ where: expect.objectContaining({ businessId, deletedAt: null }), skip: 5, take: 5, orderBy: { fullName: "asc" } }));
    signedIn("TECHNICIAN"); expect((await request(app).get("/api/v1/customers?sortBy=nope").set("Cookie", "fixflow_session=t")).status).toBe(400);
  });
  it("creates normalized customers transactionally and rejects unsafe input", async () => {
    signedIn("RECEPTIONIST"); m.customerFindFirst.mockResolvedValue(null); m.customerCreate.mockResolvedValue(customer);
    const response = await request(app).post("/api/v1/customers").set("Cookie", "fixflow_session=t").send({ fullName: "Lin Tan", phone: "+234 801-234-5678" });
    expect(response.status).toBe(201); expect(response.body.data.businessId).toBeUndefined();
    expect(m.customerCreate).toHaveBeenCalledWith(expect.objectContaining({ data: expect.objectContaining({ businessId, phone: "+2348012345678" }) }));
    expect(m.auditCreate).toHaveBeenCalledWith(expect.objectContaining({ data: expect.objectContaining({ action: "customer.created" }) }));
    signedIn("RECEPTIONIST"); expect((await request(app).post("/api/v1/customers").set("Cookie", "fixflow_session=t").send({ fullName: "Lin Tan", phone: "bad" })).status).toBe(400);
    signedIn("RECEPTIONIST"); expect((await request(app).post("/api/v1/customers").set("Cookie", "fixflow_session=t").send({ fullName: "Lin Tan", phone: "08012345678", extra: true })).status).toBe(400);
  });
  it("scopes archived updates and deletes and validates IDs", async () => {
    signedIn("OWNER"); expect((await request(app).get("/api/v1/customers/not-a-uuid").set("Cookie", "fixflow_session=t")).status).toBe(400);
    signedIn("OWNER"); m.customerFindFirst.mockResolvedValue(null); expect((await request(app).get(`/api/v1/customers/${customerId}`).set("Cookie", "fixflow_session=t")).status).toBe(404);
    signedIn("OWNER"); expect((await request(app).patch(`/api/v1/customers/${customerId}`).set("Cookie", "fixflow_session=t").send({})).status).toBe(400);
    signedIn("OWNER"); m.customerUpdateMany.mockResolvedValue({ count: 0 }); expect((await request(app).delete(`/api/v1/customers/${customerId}`).set("Cookie", "fixflow_session=t")).status).toBe(404);
    expect(m.customerUpdateMany).toHaveBeenCalledWith(expect.objectContaining({ where: { id: customerId, businessId, deletedAt: null } }));
  });
});
