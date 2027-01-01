import { Router, json } from "express";
import {
  createWorkspace,
  deleteWorkspace,
  getWorkspaces,
  updateWorkspace,
} from "../controllers/workspace.controller.js";
import { requireAuth } from "../middleware/requireauth.js";
import { sourceImportsRouter } from "./sources.routes.js";

const router = Router();

// I check the session before any workspace controller runs.
router.use(requireAuth);

// The import controllers receive workspaceId from this parent route.
router.use("/:workspaceId/sources", sourceImportsRouter);

router.get("/", getWorkspaces);
// I use json() to read the request body for create and update.
router.post("/", json(), createWorkspace);
// Express puts the ID from the URL in req.params.workspaceId for both routes below.
router.patch("/:workspaceId", json(), updateWorkspace);
router.delete("/:workspaceId", deleteWorkspace);

export default router;
