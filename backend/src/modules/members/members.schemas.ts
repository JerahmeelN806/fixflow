import { z } from "zod";

const manageableRole = z.enum(["MANAGER", "RECEPTIONIST", "TECHNICIAN"]);

export const listMembersQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export const inviteMemberSchema = z
  .object({
    email: z.string().trim().toLowerCase().email().max(254),
    role: manageableRole,
  })
  .strict();

export const updateMemberSchema = z.object({ role: manageableRole }).strict();
export const memberIdSchema = z.object({ memberId: z.string().uuid() });

export type ListMembersQuery = z.infer<typeof listMembersQuerySchema>;
export type InviteMemberInput = z.infer<typeof inviteMemberSchema>;
export type UpdateMemberInput = z.infer<typeof updateMemberSchema>;
