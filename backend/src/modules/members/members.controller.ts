import type { RequestHandler } from "express";

import { ApiError } from "../../utils/ApiError.js";
import { listMembersQuerySchema, memberIdSchema, type InviteMemberInput, type UpdateMemberInput } from "./members.schemas.js";
import { inviteMember, listMembers, removeMember, updateMemberRole } from "./members.service.js";

const tenantContext = (req: Parameters<RequestHandler>[0]) => {
  if (!req.user || !req.tenant) throw new Error("Member handlers require authentication and tenant context");
  return { businessId: req.tenant.businessId, actorUserId: req.user.id, actorRole: req.tenant.role };
};

const memberIdFrom = (value: unknown) => {
  const result = memberIdSchema.safeParse(value);
  if (!result.success) throw new ApiError("Invalid request", 400);
  return result.data.memberId;
};

export const getMembers: RequestHandler = async (req, res) => {
  const query = listMembersQuerySchema.safeParse(req.query);
  if (!query.success) throw new ApiError("Invalid request", 400);
  const data = await listMembers(tenantContext(req).businessId, query.data);
  res.status(200).json({ success: true, message: "Members retrieved successfully", data });
};

export const inviteMemberForBusiness: RequestHandler = async (req, res) => {
  const context = tenantContext(req);
  const member = await inviteMember(context.businessId, context.actorUserId, context.actorRole, req.body as InviteMemberInput);
  res.status(201).json({ success: true, message: "Member invited successfully", data: member });
};

export const updateMemberForBusiness: RequestHandler = async (req, res) => {
  const context = tenantContext(req);
  const member = await updateMemberRole(context.businessId, context.actorUserId, context.actorRole, memberIdFrom(req.params), req.body as UpdateMemberInput);
  res.status(200).json({ success: true, message: "Member updated successfully", data: member });
};

export const deleteMemberForBusiness: RequestHandler = async (req, res) => {
  const context = tenantContext(req);
  await removeMember(context.businessId, context.actorUserId, context.actorRole, memberIdFrom(req.params));
  res.status(200).json({ success: true, message: "Member removed successfully" });
};
