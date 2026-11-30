import { env } from "../../lib/env.js";
import { hashPassword, verifyPassword } from "../../lib/password.js";
import { prisma } from "../../lib/prisma.js";
import { generateSessionToken, hashSessionToken } from "../../lib/session-token.js";
import { ApiError } from "../../utils/ApiError.js";
import type { LoginInput, RegisterInput } from "./auth.schemas.js";

const isUniqueConstraintError = (error: unknown): boolean =>
  typeof error === "object" && error !== null && "code" in error && error.code === "P2002";

const invalidCredentialsError = () => new ApiError("Invalid email or password", 401);
const sessionTtlMs = env.SESSION_TTL_DAYS * 24 * 60 * 60 * 1000;

// This valid Argon2id hash is used only to make unknown-email checks take similar time.
const dummyPasswordHash =
  "$argon2id$v=19$m=19456,t=2,p=1$MTIzNDU2Nzg5MDEyMzQ1Ng$MDEyMzQ1Njc4OTAxMjM0NTY3ODkwMTIzNDU2Nzg5MDE";

export const register = async (input: RegisterInput) => {
  const passwordHash = await hashPassword(input.password);

  try {
    return await prisma.user.create({
      data: {
        name: input.name,
        email: input.email,
        passwordHash,
      },
      select: {
        id: true,
        name: true,
        email: true,
        createdAt: true,
      },
    });
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      throw new ApiError("Unable to create an account with these details", 409);
    }

    throw error;
  }
};

export const login = async (input: LoginInput) => {
  const user = await prisma.user.findUnique({
    where: { email: input.email },
    select: {
      id: true,
      name: true,
      email: true,
      passwordHash: true,
    },
  });

  if (!user) {
    await verifyPassword(dummyPasswordHash, input.password);
    throw invalidCredentialsError();
  }

  const isPasswordValid = await verifyPassword(user.passwordHash, input.password);

  if (!isPasswordValid) {
    throw invalidCredentialsError();
  }

  const token = generateSessionToken();
  const expiresAt = new Date(Date.now() + sessionTtlMs);
  const memberships = await prisma.businessMembership.findMany({
    where: { userId: user.id },
    select: { businessId: true },
  });
  const activeBusinessId = memberships.length === 1 ? memberships[0].businessId : null;

  await prisma.session.create({
    data: {
      userId: user.id,
      tokenHash: hashSessionToken(token),
      expiresAt,
      activeBusinessId,
    },
    select: { id: true },
  });

  return {
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
    },
    token,
    expiresAt,
  };
};

export const getSessionUser = async (token: string) => {
  const session = await prisma.session.findFirst({
    where: {
      tokenHash: hashSessionToken(token),
      expiresAt: { gt: new Date() },
    },
    select: {
      id: true,
      activeBusinessId: true,
      user: {
        select: {
          id: true,
          name: true,
          email: true,
        },
      },
    },
  });

  if (!session) {
    return null;
  }

  if (session.activeBusinessId === null) {
    // A membership can be granted after login, so refresh only unassigned sessions.
    const memberships = await prisma.businessMembership.findMany({
      where: { userId: session.user.id },
      select: { businessId: true },
      take: 2,
    });

    if (memberships.length === 1) {
      const activeBusinessId = memberships[0].businessId;

      await prisma.session.update({
        where: { id: session.id },
        data: { activeBusinessId },
      });

      return {
        ...session.user,
        sessionId: session.id,
        activeBusinessId,
      };
    }
  }

  return {
    ...session.user,
    sessionId: session.id,
    activeBusinessId: session.activeBusinessId,
  };
};

export const getActiveBusinessForUser = async (userId: string, activeBusinessId: string | null) => {
  if (!activeBusinessId) {
    return null;
  }

  const membership = await prisma.businessMembership.findUnique({
    where: {
      userId_businessId: {
        userId,
        businessId: activeBusinessId,
      },
    },
    select: {
      role: true,
      business: {
        select: {
          id: true,
          name: true,
        },
      },
    },
  });

  if (!membership) {
    return null;
  }

  return {
    id: membership.business.id,
    name: membership.business.name,
    role: membership.role,
  };
};

export const logout = async (token: string) => {
  await prisma.session.deleteMany({
    where: { tokenHash: hashSessionToken(token) },
  });
};
