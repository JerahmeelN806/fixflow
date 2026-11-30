import type { RequestHandler } from "express";

import { hasPermission, type Permission } from "../lib/permissions.js";
import { ApiError } from "../utils/ApiError.js";

export const requirePermission = (permission: Permission): RequestHandler => (req, _res, next) => {
  if (!req.tenant) {
    throw new Error("requirePermission must be used after requireTenant");
  }

  if (!hasPermission(req.tenant.role, permission)) {
    next(new ApiError("Forbidden", 403));
    return;
  }

  next();
};
