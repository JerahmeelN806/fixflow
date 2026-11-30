import { env } from "../../lib/env.js";
import type { RequestHandler } from "express";

import { getActiveBusinessForUser, login, logout, register } from "./auth.service.js";
import type { LoginInput, RegisterInput } from "./auth.schemas.js";

export const registerUser: RequestHandler = async (req, res) => {
  const user = await register(req.body as RegisterInput);

  res.status(201).json({
    success: true,
    message: "Account created successfully",
    data: user,
  });
};

export const loginUser: RequestHandler = async (req, res) => {
  const { user, token } = await login(req.body as LoginInput);
  const maxAge = env.SESSION_TTL_DAYS * 24 * 60 * 60 * 1000;

  res.cookie("fixflow_session", token, {
    httpOnly: true,
    sameSite: "lax",
    secure: env.NODE_ENV === "production",
    path: "/",
    maxAge,
  });

  res.status(200).json({
    success: true,
    message: "Logged in successfully",
    data: { user },
  });
};

export const logoutUser: RequestHandler = async (req, res) => {
  const token = req.cookies.fixflow_session;

  if (typeof token === "string") {
    await logout(token);
  }

  res.clearCookie("fixflow_session", {
    httpOnly: true,
    sameSite: "lax",
    secure: env.NODE_ENV === "production",
    path: "/",
  });

  res.status(200).json({
    success: true,
    message: "Logged out successfully",
  });
};

export const getCurrentUser: RequestHandler = async (req, res) => {
  if (!req.user) {
    throw new Error("getCurrentUser must be used after authenticate");
  }

  const business = await getActiveBusinessForUser(req.user.id, req.user.activeBusinessId);

  res.status(200).json({
    success: true,
    message: "Current user retrieved successfully",
    data: {
      user: {
        id: req.user.id,
        name: req.user.name,
        email: req.user.email,
      },
      business,
    },
  });
};
