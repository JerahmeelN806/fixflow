import type { RequestHandler } from "express";

import { getSessionUser } from "../modules/auth/auth.service.js";
import { ApiError } from "../utils/ApiError.js";

export const authenticate: RequestHandler = async (req, _res, next) => {
  const token = req.cookies.fixflow_session;

  if (typeof token !== "string") {
    next(new ApiError("Authentication required", 401));
    return;
  }

  const user = await getSessionUser(token);

  if (!user) {
    next(new ApiError("Authentication required", 401));
    return;
  }

  req.user = user;
  next();
};
