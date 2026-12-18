import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "./generated/prisma/client";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

function createClient() {
  const adapter = new PrismaPg({
    connectionString: process.env.DATABASE_URL!,
  });
  return new PrismaClient({ adapter });
}

// Reuse one client in every environment. On serverless hosts (Vercel), this
// stops each warm function from opening a new PostgreSQL pool.
export const prisma = globalForPrisma.prisma ?? createClient();
globalForPrisma.prisma = prisma;
