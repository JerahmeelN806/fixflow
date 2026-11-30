import type { Prisma } from "../../generated/prisma/client.js";

type AuditClient = Pick<Prisma.TransactionClient, "auditLog">;
type JsonObject = Record<string, unknown>;

const sensitiveKey = /password|hash|token|cookie/i;

const withoutSensitiveValues = (value: unknown): unknown => {
  if (Array.isArray(value)) return value.map(withoutSensitiveValues);
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value as JsonObject)
        .filter(([key]) => !sensitiveKey.test(key))
        .map(([key, child]) => [key, withoutSensitiveValues(child)]),
    );
  }
  return value;
};

export const recordAudit = (
  client: AuditClient,
  input: {
    businessId?: string | null;
    actorUserId?: string | null;
    action: string;
    entityType: string;
    entityId?: string | null;
    metadata?: JsonObject;
  },
) =>
  client.auditLog.create({
    data: {
      businessId: input.businessId ?? null,
      actorUserId: input.actorUserId ?? null,
      action: input.action,
      entityType: input.entityType,
      entityId: input.entityId ?? null,
      metadata: input.metadata
        ? (withoutSensitiveValues(input.metadata) as Prisma.InputJsonValue)
        : undefined,
    },
  });
