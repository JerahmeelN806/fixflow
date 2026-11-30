import type { RequestHandler } from "express";
import type { ZodType } from "zod";

import { ApiError } from "../utils/ApiError.js";

export const validate = (schema: ZodType): RequestHandler => (req, _res, next) => {
  const result = schema.safeParse(req.body);

  if (!result.success) {
    next(
      new ApiError(
        "Invalid request",
        400,
        result.error.issues.map((issue) => ({
          field: issue.path.join(".") || "body",
          message: issue.message,
        })),
      ),
    );
    return;
  }

  req.body = result.data;
  next();
};
