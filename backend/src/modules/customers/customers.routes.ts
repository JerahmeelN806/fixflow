import { Router } from "express";
import { authenticate } from "../../middleware/authenticate.js";
import { requirePermission } from "../../middleware/require-permission.js";
import { requireTenant } from "../../middleware/require-tenant.js";
import { validate } from "../../middleware/validate.js";
import { createCustomerForBusiness, deleteCustomerForBusiness, getCustomerForBusiness, getCustomers, updateCustomerForBusiness } from "./customers.controller.js";
import { createCustomerSchema, updateCustomerSchema } from "./customers.schemas.js";

const customerRouter = Router();
customerRouter.get("/", authenticate, requireTenant, requirePermission("customers:read"), getCustomers);
customerRouter.post("/", authenticate, requireTenant, requirePermission("customers:write"), validate(createCustomerSchema), createCustomerForBusiness);
customerRouter.get("/:customerId", authenticate, requireTenant, requirePermission("customers:read"), getCustomerForBusiness);
customerRouter.patch("/:customerId", authenticate, requireTenant, requirePermission("customers:write"), validate(updateCustomerSchema), updateCustomerForBusiness);
customerRouter.delete("/:customerId", authenticate, requireTenant, requirePermission("customers:delete"), deleteCustomerForBusiness);
export default customerRouter;
