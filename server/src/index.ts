import express, { type ErrorRequestHandler } from "express";
import { serve } from "inngest/express";
import { inngest } from "./lib/inngest/client.js";
import { indexSource } from "./lib/inngest/index.js";
import { auth } from "./lib/auth.js";
import { toNodeHandler } from "better-auth/node";
import workspaceRoutes from "./routes/workspace.routes.js";
import { sourcesRouter } from "./routes/sources.routes.js";

const app = express();

// Better Auth reads its own request body before Express parses JSON.
app.all("/api/auth/{*any}", toNodeHandler(auth));

app.use(express.json({ limit: "10mb" }));

// Invalid JSON and oversized bodies fail before the request reaches a router.
const handleJsonError: ErrorRequestHandler = (error, _req, res, next) => {
  if (error.type === "entity.parse.failed") {
    res.status(400).json({ error: "Invalid JSON body" });
    return;
  }
  if (error.type === "entity.too.large") {
    res.status(413).json({ error: "Request body too large" });
    return;
  }
  next(error);
};
app.use(handleJsonError);

// Inngest calls this endpoint to execute and retry background steps.
app.use("/api/inngest", serve({ client: inngest, functions: [indexSource] }));

// I send everything under /api/workspaces to the workspace router.
app.use("/api/workspaces", workspaceRoutes);

app.use("/api/sources", sourcesRouter);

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
