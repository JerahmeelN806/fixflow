import type { Role } from "../../generated/prisma/client.js";

declare global {
  namespace Express {
    interface Request {
      user?: {
        id: string;
        name: string;
        email: string;
        sessionId: string;
        activeBusinessId: string | null;
      };
      tenant?: {
        businessId: string;
        role: Role;
      };
    }
  }
}

export {};
