import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { db } from "./db.js";

const clientUrl = process.env.BETTER_AUTH_URL;

export const auth = betterAuth({
    baseURL: clientUrl,
    secret: process.env.BETTER_AUTH_SECRET,
    trustedOrigins: [clientUrl],
    database: prismaAdapter(db, {
        provider: "postgresql",
    }),
    socialProviders:{
        google: {
            clientId: process.env.GOOGLE_CLIENT_ID,
            clientSecret: process.env.GOOGLE_CLIENT_SECRET,
        }, 
    }
})