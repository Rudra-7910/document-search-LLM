import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { db } from "./db.js";

// Google returns to Express. The sign-in request comes from the Next.js client.
const authUrl = process.env.BETTER_AUTH_URL || "http://localhost:3000";
const clientUrl = process.env.CLIENT_URL || "http://localhost:3001";
const googleClientId = process.env.GOOGLE_CLIENT_ID;
const googleClientSecret = process.env.GOOGLE_CLIENT_SECRET;

if (!googleClientId || !googleClientSecret) {
  throw new Error("Set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in server/.env");
}

export const auth = betterAuth({
  baseURL: authUrl,
  secret: process.env.BETTER_AUTH_SECRET,
  trustedOrigins: [new URL(authUrl).origin, new URL(clientUrl).origin],
  onAPIError: { errorURL: new URL("/login", clientUrl).href },
  // Better Auth reads and saves users and sessions through Prisma.
  database: prismaAdapter(db, { provider: "postgresql" }),
  socialProviders: {
    google: {
      clientId: googleClientId,
      clientSecret: googleClientSecret,
    },
  },
});
