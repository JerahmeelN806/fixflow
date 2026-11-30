import { Router } from "express";

import { authenticate } from "../../middleware/authenticate.js";
import { validate } from "../../middleware/validate.js";
import { loginLimiter, registerLimiter } from "../../middleware/rate-limit.js";
import { getCurrentUser, loginUser, logoutUser, registerUser } from "./auth.controller.js";
import { loginSchema, registerSchema } from "./auth.schemas.js";

const authRouter = Router();

authRouter.post("/register", registerLimiter, validate(registerSchema), registerUser);
authRouter.post("/login", loginLimiter, validate(loginSchema), loginUser);
authRouter.post("/logout", logoutUser);
authRouter.get("/me", authenticate, getCurrentUser);

export default authRouter;
