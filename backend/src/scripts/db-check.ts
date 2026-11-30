import { logger } from "../lib/logger.js";
import { prisma } from "../lib/prisma.js";

async function checkDatabase() {
  try {
    await prisma.$queryRaw`SELECT 1`;
    logger.info("Database connection check succeeded.");
  } catch {
    logger.error("Database connection check failed.");
    process.exitCode = 1;
  } finally {
    await prisma.$disconnect();
  }
}

await checkDatabase();
