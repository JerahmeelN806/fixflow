import { Role } from "../../../generated/prisma/client.js";

import { recordAudit } from "../../lib/audit.js";
import { prisma } from "../../lib/prisma.js";
import { ApiError } from "../../utils/ApiError.js";
import type { InviteMemberInput, ListMembersQuery, UpdateMemberInput } from "./members.schemas.js";

type ManageableRole = Exclude<Role, "OWNER">;

export const canManageRole = (actorRole: Role, targetRole: Role): boolean => {
  if (targetRole === Role.OWNER) return false;
  if (actorRole === Role.OWNER) return true;
  return actorRole === Role.MANAGER && (targetRole === Role.RECEPTIONIST || targetRole === Role.TECHNICIAN);
};

const ensureCanManage = (actorRole: Role, targetRole: Role) => {
  if (!canManageRole(actorRole, targetRole)) {
    throw new ApiError("You are not allowed to manage this role", 403);
  }
};

const memberSelect = {
  id: true,
  role: true,
  createdAt: true,
  user: { select: { id: true, name: true, email: true } },
} as const;

export const listMembers = async (businessId: string, { page, limit }: ListMembersQuery) => {
  const where = { businessId };
  const [items, total] = await Promise.all([
    prisma.businessMembership.findMany({
      where,
      select: memberSelect,
      orderBy: { createdAt: "asc" },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.businessMembership.count({ where }),
  ]);
  return { items, page, limit, total };
};

export const inviteMember = async (
  businessId: string,
  actorUserId: string,
  actorRole: Role,
  input: InviteMemberInput,
) => {
  ensureCanManage(actorRole, input.role);
  const user = await prisma.user.findUnique({
    where: { email: input.email },
    select: { id: true, name: true, email: true },
  });
  if (!user) throw new ApiError("No account found for this email. Ask them to register first.", 404);

  const existing = await prisma.businessMembership.findUnique({
    where: { userId_businessId: { userId: user.id, businessId } },
    select: { id: true },
  });
  if (existing) throw new ApiError("User is already a member", 409);

  return prisma.$transaction(async (tx) => {
    const member = await tx.businessMembership.create({
      data: { userId: user.id, businessId, role: input.role },
      select: memberSelect,
    });
    await recordAudit(tx, {
      businessId,
      actorUserId,
      action: "member.invited",
      entityType: "business_membership",
      entityId: member.id,
      metadata: { targetUserId: user.id, role: input.role },
    });
    return member;
  });
};

const getScopedMember = (memberId: string, businessId: string) =>
  prisma.businessMembership.findFirst({
    where: { id: memberId, businessId },
    select: { id: true, userId: true, role: true },
  });

const ensureMemberChangeAllowed = (actorUserId: string, actorRole: Role, member: { userId: string; role: Role }, nextRole?: ManageableRole) => {
  if (member.userId === actorUserId) throw new ApiError("You cannot change or remove your own membership", 403);
  ensureCanManage(actorRole, member.role);
  if (nextRole) ensureCanManage(actorRole, nextRole);
};

export const updateMemberRole = async (
  businessId: string,
  actorUserId: string,
  actorRole: Role,
  memberId: string,
  input: UpdateMemberInput,
) => {
  const member = await getScopedMember(memberId, businessId);
  if (!member) throw new ApiError("Member not found", 404);
  ensureMemberChangeAllowed(actorUserId, actorRole, member, input.role);
  return prisma.$transaction(async (tx) => {
    const updated = await tx.businessMembership.update({
      where: { id: member.id },
      data: { role: input.role },
      select: memberSelect,
    });
    await recordAudit(tx, {
      businessId, actorUserId, action: "member.role_changed", entityType: "business_membership", entityId: member.id,
      metadata: { targetUserId: member.userId, previousRole: member.role, role: input.role },
    });
    return updated;
  });
};

export const removeMember = async (businessId: string, actorUserId: string, actorRole: Role, memberId: string) => {
  const member = await getScopedMember(memberId, businessId);
  if (!member) throw new ApiError("Member not found", 404);
  ensureMemberChangeAllowed(actorUserId, actorRole, member);
  await prisma.$transaction(async (tx) => {
    await tx.businessMembership.delete({ where: { id: member.id } });
    await tx.session.updateMany({ where: { userId: member.userId, activeBusinessId: businessId }, data: { activeBusinessId: null } });
    await recordAudit(tx, {
      businessId, actorUserId, action: "member.removed", entityType: "business_membership", entityId: member.id,
      metadata: { targetUserId: member.userId, role: member.role },
    });
  });
};
