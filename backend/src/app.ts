import cookieParser from "cookie-parser";
import express from "express";
import helmet from "helmet";

import { env } from "./lib/env.js";
import { csrfProtection } from "./middleware/csrf-protection.js";
import authRouter from "./modules/auth/auth.routes.js";
import businessRouter from "./modules/businesses/business.routes.js";
import memberRouter from "./modules/members/members.routes.js";
import customerRouter from "./modules/customers/customers.routes.js";
import { errorHandler, notFound } from "./middleware/error-handler.js";
import { apiLimiter } from "./middleware/rate-limit.js";

export const app = express();

// Trust proxy headers only when configured so rate limiting can identify real client IPs.
app.set("trust proxy", env.TRUST_PROXY);
app.use(helmet());
app.use(csrfProtection);
app.use(express.json({ limit: "1mb" }));
app.use(cookieParser());
app.use("/api", (_req, res, next) => {
  res.set("Cache-Control", "no-store");
  next();
});
app.use("/api/v1", apiLimiter);

app.get("/api/v1/health", (_req, res) => {
  res.status(200).json({
    success: true,
    message: "OK",
    data: { status: "up" },
  });
});

app.use("/api/v1/auth", authRouter);
app.use("/api/v1/businesses", businessRouter);
app.use("/api/v1/members", memberRouter);
app.use("/api/v1/customers", customerRouter);

app.use(notFound);
app.use(errorHandler);

export default app;
