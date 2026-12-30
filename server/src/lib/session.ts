import { auth } from "./auth.js";

// I get the session type from Better Auth so it stays in sync with my auth config.
export type Session = typeof auth.$Infer.Session;
