import type { RequestHandler } from "express";

import { prisma } from "../lib/prisma.js";
import { ApiError } from "../utils/ApiError.js";

export const requireTenant: RequestHandler = async (req, _res, next) => {
  if (!req.user) {
    next(new ApiError("Authentication required", 401));
    return;
  }

  const { id: userId, activeBusinessId } = req.user;

  if (!activeBusinessId) {
    next(new ApiError("No active business", 403));
    return;
  }

  const membership = await prisma.businessMembership.findUnique({
    where: {
      userId_businessId: {
        userId,
        businessId: activeBusinessId,
      },
    },
    select: { role: true },
  });

  if (!membership) {
    next(new ApiError("No access to this business", 403));
    return;
  }

  req.tenant = {
    businessId: activeBusinessId,
    role: membership.role,
  };
  next();
};
