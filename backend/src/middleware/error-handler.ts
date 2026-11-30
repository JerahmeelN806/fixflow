import type { ErrorRequestHandler, RequestHandler } from "express";

import { logger } from "../lib/logger.js";
import { ApiError } from "../utils/ApiError.js";

const isClientBodyParserError = (error: unknown, type: string): boolean =>
  typeof error === "object" &&
  error !== null &&
  "type" in error &&
  error.type === type &&
  "status" in error &&
  typeof error.status === "number" &&
  error.status >= 400 &&
  error.status < 500;

export const notFound: RequestHandler = (req) => {
  throw new ApiError(`Route ${req.method} ${req.originalUrl} not found`, 404);
};

export const errorHandler: ErrorRequestHandler = (error, _req, res, _next) => {
  if (error instanceof ApiError) {
    res.status(error.statusCode).json({
      success: false,
      message: error.message,
      errors: error.errors ?? [],
    });
    return;
  }

  if (isClientBodyParserError(error, "entity.parse.failed")) {
    res.status(400).json({
      success: false,
      message: "Invalid JSON in request body",
    });
    return;
  }

  if (isClientBodyParserError(error, "entity.too.large")) {
    res.status(413).json({
      success: false,
      message: "Request body too large",
    });
    return;
  }

  logger.error(error, "Unhandled application error");
  res.status(500).json({
    success: false,
    message: "Internal server error",
  });
};
