import { Role } from "../../generated/prisma/client.js";

export type Permission =
  | "business:read"
  | "business:update"
  | "members:read"
  | "members:manage"
  | "customers:read"
  | "customers:write"
  | "customers:delete";

// New modules add their own permissions here.
export const rolePermissions: Record<Role, readonly Permission[]> = {
  [Role.OWNER]: ["business:read", "business:update", "members:read", "members:manage", "customers:read", "customers:write", "customers:delete"],
  [Role.MANAGER]: ["business:read", "members:read", "members:manage", "customers:read", "customers:write", "customers:delete"],
  [Role.RECEPTIONIST]: ["business:read", "customers:read", "customers:write"],
  [Role.TECHNICIAN]: ["business:read", "customers:read"],
};

export const hasPermission = (role: Role, permission: Permission): boolean =>
  rolePermissions[role].includes(permission);
