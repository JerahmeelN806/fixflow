import { z } from "zod";

const optionalText = (maxLength: number) => z.string().trim().max(maxLength).optional();

export const createBusinessSchema = z
  .object({
    name: z.string().trim().min(2).max(100),
    phone: optionalText(30),
    address: optionalText(255),
  })
  .strict();

export type CreateBusinessInput = z.infer<typeof createBusinessSchema>;

export const updateBusinessSchema = z
  .object({
    name: z.string().trim().min(2).max(100).optional(),
    phone: optionalText(30),
    address: optionalText(255),
  })
  .strict()
  .refine((input) => Object.values(input).some((value) => value !== undefined), {
    message: "At least one field is required",
  });

export type UpdateBusinessInput = z.infer<typeof updateBusinessSchema>;
