import { z } from "zod";

const optionalText = (max: number) => z.string().trim().max(max).optional().nullable();
const phone = z.string().trim().min(1);

export const customerIdSchema = z.object({ customerId: z.string().uuid() });
export const listCustomersQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().trim().max(100).optional(),
  sortBy: z.enum(["createdAt", "fullName"]).default("createdAt"),
  order: z.enum(["asc", "desc"]).default("desc"),
});
export const createCustomerSchema = z.object({
  fullName: z.string().trim().min(2).max(100), phone,
  email: z.string().trim().toLowerCase().email().max(254).optional(),
  address: z.string().trim().max(255).optional(), notes: z.string().trim().max(1000).optional(),
}).strict();
export const updateCustomerSchema = z.object({
  fullName: z.string().trim().min(2).max(100).optional(), phone: phone.optional(),
  email: z.string().trim().toLowerCase().email().max(254).optional().nullable(),
  address: optionalText(255), notes: optionalText(1000),
}).strict().refine((input) => Object.values(input).some((value) => value !== undefined), { message: "At least one field is required" });
export type CreateCustomerInput = z.infer<typeof createCustomerSchema>;
export type UpdateCustomerInput = z.infer<typeof updateCustomerSchema>;
export type ListCustomersQuery = z.infer<typeof listCustomersQuerySchema>;
