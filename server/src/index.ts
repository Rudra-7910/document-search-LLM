import express from "express";
import { auth } from "./lib/auth.js";
import { toNodeHandler } from "better-auth/node";
import workspaceRoutes from "./routes/workspace.routes.js";
import { sourcesRouter } from "./routes/sources.routes.js";

const app = express();

// I send sign-in, sign-out and session requests to Better Auth.
app.all('/api/auth/{*any}', toNodeHandler(auth));

// I send everything under /api/workspaces to the workspace router.
app.use("/api/workspaces", workspaceRoutes);

//use sourcesRouter for sources routes
app.use("/api/sources",sourcesRouter);

//health of server 
// I use this route to check that Express can respond.
app.get("/health", (req, res) => {
  res.send("Server is healthy");
});


// I run a small query to check that the server can also reach Neon.
app.get("/health/db", async (req, res) => {
  try {
    const { db } = await import("./lib/db.js");
    await db.$queryRaw`SELECT 1`;
    res.json({ database: "connected" });
  } catch {
    res.status(503).json({ database: "unavailable" });
  }
});


app.listen(3000, () => {
  console.log("Server is running on port 3000");
});
