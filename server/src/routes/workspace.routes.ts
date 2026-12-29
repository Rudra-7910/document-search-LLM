import { Router, json } from "express";
import {
  createWorkspace,
  deleteWorkspace,
  getWorkspaces,
  updateWorkspace,
} from "../controllers/workspace.controller.js";
import { requireAuth } from "../middleware/requireauth.js";

const router = Router();

router.use(requireAuth);

router.get("/", getWorkspaces);
router.post("/", json(), createWorkspace);
router.patch("/:workspaceId", json(), updateWorkspace);
router.delete("/:workspaceId", deleteWorkspace);

export default router;
