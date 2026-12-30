import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { db } from "./db.js";

// I use this URL for Better Auth and include it in the list of trusted origins.
const clientUrl = process.env.BETTER_AUTH_URL;

export const auth = betterAuth({
    baseURL: clientUrl,
    secret: process.env.BETTER_AUTH_SECRET,
    trustedOrigins: [clientUrl],
    // I let Better Auth read and save users and sessions through Prisma.
    database: prismaAdapter(db, {
        provider: "postgresql",
    }),
    // I load the Google sign-in credentials from the server environment.
    socialProviders:{
        google: {
            clientId: process.env.GOOGLE_CLIENT_ID,
            clientSecret: process.env.GOOGLE_CLIENT_SECRET,
        }, 
    }
})