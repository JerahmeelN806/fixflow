import pino from "pino";

import { env } from "./env.js";

export const logger = pino({
  level: env.LOG_LEVEL,
  redact: {
    paths: [
      "req.body.password",
      "password",
      "passwordHash",
      "req.headers.cookie",
      "req.headers.authorization",
      'req.headers["set-cookie"]',
      'res.headers["set-cookie"]',
    ],
    censor: "[Redacted]",
  },
});
