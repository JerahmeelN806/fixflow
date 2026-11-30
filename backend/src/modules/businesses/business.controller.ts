import { Role } from "../../../generated/prisma/client.js";
import type { RequestHandler } from "express";

import {
  createBusiness,
  getCurrentBusiness,
  updateCurrentBusiness,
} from "./business.service.js";
import type { CreateBusinessInput, UpdateBusinessInput } from "./business.schemas.js";

export const createBusinessForUser: RequestHandler = async (req, res) => {
  if (!req.user) {
    throw new Error("createBusinessForUser must be used after authenticate");
  }

  const business = await createBusiness(
    req.body as CreateBusinessInput,
    req.user.id,
    req.user.sessionId,
  );

  res.status(201).json({
    success: true,
    message: "Business created successfully",
    data: {
      ...business,
      role: Role.OWNER,
    },
  });
};

export const getCurrentBusinessForUser: RequestHandler = async (req, res) => {
  if (!req.tenant) {
    throw new Error("getCurrentBusinessForUser must be used after requireTenant");
  }

  const business = await getCurrentBusiness(req.tenant.businessId);

  res.status(200).json({
    success: true,
    message: "Current business retrieved successfully",
    data: {
      ...business,
      myRole: req.tenant.role,
    },
  });
};

export const updateCurrentBusinessForUser: RequestHandler = async (req, res) => {
  if (!req.tenant) {
    throw new Error("updateCurrentBusinessForUser must be used after requireTenant");
  }
  if (!req.user) {
    throw new Error("updateCurrentBusinessForUser must be used after authenticate");
  }

  const business = await updateCurrentBusiness(
    req.tenant.businessId,
    req.user.id,
    req.body as UpdateBusinessInput,
  );

  res.status(200).json({
    success: true,
    message: "Business updated successfully",
    data: business,
  });
};
