import type {NextFunction, Request, Response} from "express";
import {auth} from "../lib/auth.js";
import type {Session} from "../lib/session.js";
import {fromNodeHeaders} from "better-auth/node";


// I tell TypeScript that an Express request can carry a session after login.
declare module "express-serve-static-core" {
  interface Request {
    session?: Session;
  }
}

// I pass the request headers to Better Auth so it can verify the session cookie.
export async function requireAuth(req: Request, res: Response, next: NextFunction):Promise<void> {
  const session: Session | null = await auth.api.getSession({headers: fromNodeHeaders(req.headers)})
  // I stop here if the session is missing or invalid.
  if (!session) {
    res.status(401).json({error: "Unauthorized"});
    return;
  }
  // I attach the verified session before next() passes control to the next handler.
  req.session= session;
  next();
}

