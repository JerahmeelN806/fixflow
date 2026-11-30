import { Role } from "../generated/prisma/client.js";
import { describe, expect, it } from "vitest";

import { hasPermission, rolePermissions } from "../src/lib/permissions.js";

describe("permissions", () => {
  it("assigns the expected permissions to each role", () => {
    expect(rolePermissions[Role.OWNER]).toEqual([
      "business:read",
      "business:update",
      "members:read",
      "members:manage",
      "customers:read",
      "customers:write",
      "customers:delete",
    ]);
    expect(rolePermissions[Role.MANAGER]).toEqual([
      "business:read",
      "members:read",
      "members:manage",
      "customers:read",
      "customers:write",
      "customers:delete",
    ]);
    expect(rolePermissions[Role.RECEPTIONIST]).toEqual(["business:read", "customers:read", "customers:write"]);
    expect(rolePermissions[Role.TECHNICIAN]).toEqual(["business:read", "customers:read"]);
  });

  it("returns false for permissions a role does not have", () => {
    expect(hasPermission(Role.MANAGER, "business:update")).toBe(false);
    expect(hasPermission(Role.RECEPTIONIST, "members:read")).toBe(false);
    expect(hasPermission(Role.TECHNICIAN, "members:manage")).toBe(false);
  });
});
