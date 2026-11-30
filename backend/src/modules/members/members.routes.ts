import { Router } from "express";

import { authenticate } from "../../middleware/authenticate.js";
import { createRateLimiter } from "../../middleware/rate-limit.js";
import { requirePermission } from "../../middleware/require-permission.js";
import { requireTenant } from "../../middleware/require-tenant.js";
import { validate } from "../../middleware/validate.js";
import { deleteMemberForBusiness, getMembers, inviteMemberForBusiness, updateMemberForBusiness } from "./members.controller.js";
import { inviteMemberSchema, updateMemberSchema } from "./members.schemas.js";

const memberRouter = Router();
const inviteLimiter = createRateLimiter({ windowMs: 60 * 60 * 1000, max: 20, message: "Too many invite attempts. Please try again later." });

memberRouter.get("/", authenticate, requireTenant, requirePermission("members:read"), getMembers);
memberRouter.post("/invite", authenticate, requireTenant, requirePermission("members:manage"), inviteLimiter, validate(inviteMemberSchema), inviteMemberForBusiness);
memberRouter.patch("/:memberId", authenticate, requireTenant, requirePermission("members:manage"), validate(updateMemberSchema), updateMemberForBusiness);
memberRouter.delete("/:memberId", authenticate, requireTenant, requirePermission("members:manage"), deleteMemberForBusiness);

export default memberRouter;
