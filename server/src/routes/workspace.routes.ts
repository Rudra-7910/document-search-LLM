import { Router } from "express";
import {
  createWorkspace,
  deleteWorkspace,
  getWorkspaces,
  updateWorkspace,
} from "../controllers/workspace.controller.js";
import { requireAuth } from "../middleware/requireauth.js";
import { sourceImportsRouter } from "./sources.routes.js";
import { chatRouter } from "./chat.routes.js";

const router = Router();

// I check the session before any workspace controller runs.
router.use(requireAuth);

// The import controllers receive workspaceId from this parent route.
router.use("/:workspaceId/sources", sourceImportsRouter);
router.use("/:workspaceId/notebooks/:notebookId/conversations", chatRouter);

router.get("/", getWorkspaces);
router.post("/", createWorkspace);
// Express puts the ID from the URL in req.params.workspaceId for both routes below.
router.patch("/:workspaceId", updateWorkspace);
router.delete("/:workspaceId", deleteWorkspace);

export default router;
