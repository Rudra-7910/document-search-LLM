import express from "express";
import { auth } from "./lib/auth.js";
import { toNodeHandler } from "better-auth/node";
import workspaceRoutes from "./routes/workspace.routes.js";

const app = express();
app.all('/api/auth/{*any}', toNodeHandler(auth));
app.use("/api/workspaces", workspaceRoutes);

app.get("/", (req, res) => {
  res.send("Hello, World!");
});

app.get("/health", (req, res) => {
  res.send("Server is healthy");
});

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
