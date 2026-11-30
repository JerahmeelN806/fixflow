import type { RequestHandler } from "express";

import { env } from "../lib/env.js";
import { ApiError } from "../utils/ApiError.js";

const safeMethods = new Set(["GET", "HEAD", "OPTIONS"]);

export const csrfProtection: RequestHandler = (req, _res, next) => {
  if (safeMethods.has(req.method)) {
    next();
    return;
  }

  const origin = req.get("origin");
  const hasAllowedOrigin = origin !== undefined && env.ALLOWED_ORIGINS.includes(origin);

  if (origin && !hasAllowedOrigin) {
    next(new ApiError("Forbidden", 403));
    return;
  }

  if (req.get("sec-fetch-site") === "cross-site" && !hasAllowedOrigin) {
    next(new ApiError("Forbidden", 403));
    return;
  }

  // Requests without Origin are allowed for non-browser clients that cannot be CSRF-attacked.
  const hasBody = Number(req.get("content-length") ?? 0) > 0 || req.get("transfer-encoding") !== undefined;

  if (hasBody && !req.is("application/json")) {
    next(new ApiError("Content-Type must be application/json", 415));
    return;
  }

  next();
};
