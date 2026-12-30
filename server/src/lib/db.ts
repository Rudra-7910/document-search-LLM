import "dotenv/config";
import { PrismaNeon } from "@prisma/adapter-neon";
import { PrismaClient } from "../generated/prisma/client.js";

let prisma: PrismaClient | undefined;

// I reuse one Prisma client across requests to avoid creating a new one each time.
export function getPrisma() {
  if (prisma) return prisma;

  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("Set DATABASE_URL in server/.env");
  }

  // I give the Neon adapter up to 10 seconds to connect.
  const adapter = new PrismaNeon({ connectionString, connectionTimeoutMillis: 10000 });
  prisma = new PrismaClient({ adapter });
  return prisma;
}

// I share this client with Better Auth and the workspace repository.
export const db = getPrisma();
