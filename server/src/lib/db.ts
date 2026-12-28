import "dotenv/config";
import { PrismaNeon } from "@prisma/adapter-neon";
import { PrismaClient } from "../generated/prisma/client.js";

let prisma: PrismaClient | undefined;

export function getPrisma() {
  if (prisma) return prisma;

  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("Set DATABASE_URL in server/.env");
  }

  const adapter = new PrismaNeon({ connectionString, connectionTimeoutMillis: 10000 });
  prisma = new PrismaClient({ adapter });
  return prisma;
}

export const db = getPrisma();
