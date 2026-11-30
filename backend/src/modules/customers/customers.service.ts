import { recordAudit } from "../../lib/audit.js";
import { prisma } from "../../lib/prisma.js";
import { paginationMeta } from "../../utils/pagination.js";
import { ApiError } from "../../utils/ApiError.js";
import type { CreateCustomerInput, ListCustomersQuery, UpdateCustomerInput } from "./customers.schemas.js";

const customerSelect = { id: true, fullName: true, phone: true, email: true, address: true, notes: true, createdAt: true, updatedAt: true } as const;
const phonePattern = /^\+?[0-9]{7,15}$/;
export const normalizePhone = (value: string) => value.replace(/[\s\-()]/g, "");
const validatedPhone = (phone: string) => {
  const normalized = normalizePhone(phone);
  if (!phonePattern.test(normalized)) throw new ApiError("Invalid phone number", 400);
  return normalized;
};
const duplicatePhone = async (businessId: string, phone: string, excludeId?: string) => prisma.customer.findFirst({
  where: { businessId, phone, deletedAt: null, ...(excludeId ? { id: { not: excludeId } } : {}) }, select: { id: true },
});

export const listCustomers = async (businessId: string, query: ListCustomersQuery) => {
  const where = {
    businessId, deletedAt: null,
    ...(query.search ? { OR: [
      { fullName: { contains: query.search, mode: "insensitive" as const } },
      { phone: { contains: query.search, mode: "insensitive" as const } },
      { email: { contains: query.search, mode: "insensitive" as const } },
    ] } : {}),
  };
  const [items, total] = await Promise.all([
    prisma.customer.findMany({ where, select: customerSelect, orderBy: { [query.sortBy]: query.order }, skip: (query.page - 1) * query.limit, take: query.limit }),
    prisma.customer.count({ where }),
  ]);
  return { items, meta: paginationMeta(query.page, query.limit, total) };
};
export const getCustomer = (businessId: string, id: string) => prisma.customer.findFirst({ where: { id, businessId, deletedAt: null }, select: customerSelect });

export const createCustomer = async (businessId: string, actorUserId: string, input: CreateCustomerInput) => {
  const phone = validatedPhone(input.phone);
  if (await duplicatePhone(businessId, phone)) throw new ApiError("A customer with this phone number already exists", 409);
  return prisma.$transaction(async (tx) => {
    const customer = await tx.customer.create({ data: { ...input, phone, businessId }, select: customerSelect });
    await recordAudit(tx, { businessId, actorUserId, action: "customer.created", entityType: "customer", entityId: customer.id, metadata: { customerId: customer.id } });
    return customer;
  });
};

export const updateCustomer = async (businessId: string, actorUserId: string, id: string, input: UpdateCustomerInput) => {
  const data = { ...input, ...(input.phone === undefined ? {} : { phone: validatedPhone(input.phone) }) };
  if (data.phone && await duplicatePhone(businessId, data.phone, id)) throw new ApiError("A customer with this phone number already exists", 409);
  return prisma.$transaction(async (tx) => {
    const result = await tx.customer.updateMany({ where: { id, businessId, deletedAt: null }, data });
    if (result.count === 0) throw new ApiError("Customer not found", 404);
    const customer = await tx.customer.findFirstOrThrow({ where: { id, businessId, deletedAt: null }, select: customerSelect });
    await recordAudit(tx, { businessId, actorUserId, action: "customer.updated", entityType: "customer", entityId: id, metadata: { changedFields: Object.keys(input) } });
    return customer;
  });
};

export const archiveCustomer = async (businessId: string, actorUserId: string, id: string) => {
  await prisma.$transaction(async (tx) => {
    // Keep historical references intact because repairs and invoices will reference customers.
    const result = await tx.customer.updateMany({ where: { id, businessId, deletedAt: null }, data: { deletedAt: new Date() } });
    if (result.count === 0) throw new ApiError("Customer not found", 404);
    await recordAudit(tx, { businessId, actorUserId, action: "customer.archived", entityType: "customer", entityId: id, metadata: { customerId: id } });
  });
};
