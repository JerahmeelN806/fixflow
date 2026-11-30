import { Router } from "express";

import { authenticate } from "../../middleware/authenticate.js";
import { requirePermission } from "../../middleware/require-permission.js";
import { requireTenant } from "../../middleware/require-tenant.js";
import { validate } from "../../middleware/validate.js";
import {
  createBusinessForUser,
  getCurrentBusinessForUser,
  updateCurrentBusinessForUser,
} from "./business.controller.js";
import { createBusinessSchema, updateBusinessSchema } from "./business.schemas.js";

const businessRouter = Router();

businessRouter.post("/", authenticate, validate(createBusinessSchema), createBusinessForUser);
businessRouter.get(
  "/current",
  authenticate,
  requireTenant,
  requirePermission("business:read"),
  getCurrentBusinessForUser,
);
businessRouter.patch(
  "/current",
  authenticate,
  requireTenant,
  requirePermission("business:update"),
  validate(updateBusinessSchema),
  updateCurrentBusinessForUser,
);

export default businessRouter;
