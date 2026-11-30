import type { RequestHandler } from "express";

import { ApiError } from "../../utils/ApiError.js";
import { archiveCustomer, createCustomer, getCustomer, listCustomers, updateCustomer } from "./customers.service.js";
import { customerIdSchema, listCustomersQuerySchema, type CreateCustomerInput, type UpdateCustomerInput } from "./customers.schemas.js";

const context = (req: Parameters<RequestHandler>[0]) => {
  if (!req.user || !req.tenant) throw new Error("Customer handlers require authentication and tenant context");
  return { businessId: req.tenant.businessId, actorUserId: req.user.id };
};
const customerId = (params: unknown) => {
  const result = customerIdSchema.safeParse(params);
  if (!result.success) throw new ApiError("Invalid request", 400);
  return result.data.customerId;
};
export const getCustomers: RequestHandler = async (req, res) => {
  const query = listCustomersQuerySchema.safeParse(req.query);
  if (!query.success) throw new ApiError("Invalid request", 400);
  const data = await listCustomers(context(req).businessId, query.data);
  res.status(200).json({ success: true, message: "Customers retrieved successfully", data });
};
export const createCustomerForBusiness: RequestHandler = async (req, res) => {
  const tenant = context(req);
  const customer = await createCustomer(tenant.businessId, tenant.actorUserId, req.body as CreateCustomerInput);
  res.status(201).json({ success: true, message: "Customer created successfully", data: customer });
};
export const getCustomerForBusiness: RequestHandler = async (req, res) => {
  const customer = await getCustomer(context(req).businessId, customerId(req.params));
  if (!customer) throw new ApiError("Customer not found", 404);
  res.status(200).json({ success: true, message: "Customer retrieved successfully", data: customer });
};
export const updateCustomerForBusiness: RequestHandler = async (req, res) => {
  const tenant = context(req);
  const customer = await updateCustomer(tenant.businessId, tenant.actorUserId, customerId(req.params), req.body as UpdateCustomerInput);
  res.status(200).json({ success: true, message: "Customer updated successfully", data: customer });
};
export const deleteCustomerForBusiness: RequestHandler = async (req, res) => {
  const tenant = context(req);
  await archiveCustomer(tenant.businessId, tenant.actorUserId, customerId(req.params));
  res.status(200).json({ success: true, message: "Customer archived successfully" });
};
