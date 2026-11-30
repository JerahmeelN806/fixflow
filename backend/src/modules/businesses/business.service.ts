import { Role } from "../../../generated/prisma/client.js";
import { prisma } from "../../lib/prisma.js";
import { recordAudit } from "../../lib/audit.js";
import type { CreateBusinessInput, UpdateBusinessInput } from "./business.schemas.js";

const businessSelect = {
  id: true,
  name: true,
  phone: true,
  address: true,
  createdAt: true,
} as const;

export const createBusiness = async (
  input: CreateBusinessInput,
  userId: string,
  sessionId: string,
) =>
  prisma.$transaction(async (tx) => {
    const business = await tx.business.create({
      data: input,
      select: businessSelect,
    });

    await tx.businessMembership.create({
      data: {
        userId,
        businessId: business.id,
        role: Role.OWNER,
      },
    });

    await tx.session.update({
      where: { id: sessionId },
      data: { activeBusinessId: business.id },
    });

    await recordAudit(tx, {
      businessId: business.id,
      actorUserId: userId,
      action: "business.created",
      entityType: "business",
      entityId: business.id,
    });

    return business;
  });

export const getCurrentBusiness = (businessId: string) =>
  prisma.business.findUnique({
    where: { id: businessId },
    select: businessSelect,
  });

export const updateCurrentBusiness = (businessId: string, actorUserId: string, input: UpdateBusinessInput) =>
  prisma.$transaction(async (tx) => {
    const business = await tx.business.update({
      where: { id: businessId },
      data: input,
      select: businessSelect,
    });
    await recordAudit(tx, {
      businessId,
      actorUserId,
      action: "business.updated",
      entityType: "business",
      entityId: businessId,
      metadata: { changedFields: Object.keys(input) },
    });
    return business;
  });
