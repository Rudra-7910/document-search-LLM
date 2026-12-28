import type {NextFunction, Request, Response} from "express";
import {auth} from "../lib/auth.js";
import type {Session} from "../lib/session.js";
import {fromNodeHeaders} from "better-auth/node";


declare module "express-serve-static-core" {
  interface Request {
    session?: Session;
  }
}

export async function requireAuth(req: Request, res: Response, next: NextFunction):Promise<void> {
  const session: Session | null = await auth.api.getSession({headers: fromNodeHeaders(req.headers)})
  if (!session) {
    res.status(401).json({error: "Unauthorized"});
    return;
  }
  req.session= session;
  next();
}

