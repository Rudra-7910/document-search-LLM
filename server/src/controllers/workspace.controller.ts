import type { Request, Response } from "express";

import {
  createWorkspaceForUser,
  deleteWorkspaceForUser,
  getWorkspacesForUser,
  updateWorkspaceForUser,
} from "../services/workspace.services.js";

import { UnauthorizedError } from "../types/app-errors.js";

import { asyncHandler } from "../utils/async-handler.js";
import {
  createWorkspaceSchema,
  updateWorkspaceSchema,
  workspaceIdParamSchema,
} from "../validators/workspace.validator.js";

// I get the logged-in user's ID from the session that requireAuth attached.
function getSessionUserId(req: Request) {
  const userId = req.session?.user.id;
  if (!userId) throw new UnauthorizedError();
  return userId;
}

// I validate the ID from the URL here. The repository checks ownership later.
function getWorkspaceId(req: Request, res: Response) {
  // safeParse gives me either the validated ID or a list of issues I can send back.
  const result = workspaceIdParamSchema.safeParse(req.params);
  if (!result.success) {
    res.status(400).json({
      error: "Invalid workspace ID",
      issues: result.error.issues,
    });
    return;
  }
  return result.data.workspaceId;
}

// I ask the service for all workspaces this user belongs to.
export const getWorkspaces = asyncHandler(async (req, res) => {
  const userId = getSessionUserId(req);
  const workspaces = await getWorkspacesForUser(userId);

  res.status(200).json({ workspaces });
});

// I validate the name and slug before asking the service to create the workspace.
export const createWorkspace = asyncHandler(async (req, res) => {
  const userId = getSessionUserId(req);
  const result = createWorkspaceSchema.safeParse(req.body);

  if (!result.success) {
    res.status(400).json({
      error: "Invalid workspace data",
      issues: result.error.issues,
    });
    return;
  }

  // I pass result.data so only validated fields reach the service.
  const workspace = await createWorkspaceForUser(userId, result.data);
  res.status(201).json({ workspace });
});

// I get the user ID from the session and the workspace ID from the URL.
export const updateWorkspace = asyncHandler(async (req, res) => {
  const userId = getSessionUserId(req);
  const workspaceId = getWorkspaceId(req, res);
  // I stop the controller if getWorkspaceId already sent a 400 response.
  if (!workspaceId) return;

  // I check the fields the user wants to change before calling the service.
  const result = updateWorkspaceSchema.safeParse(req.body);
  if (!result.success) {
    res.status(400).json({
      error: "Invalid workspace data",
      issues: result.error.issues,
    });
    return;
  }

  const workspace = await updateWorkspaceForUser(userId, workspaceId, result.data);
  res.status(200).json({ workspace });
});

// I pass both IDs so the repository can delete only a workspace this user owns.
export const deleteWorkspace = asyncHandler(async (req, res) => {
  const userId = getSessionUserId(req);
  const workspaceId = getWorkspaceId(req, res);
  if (!workspaceId) return;

  await deleteWorkspaceForUser(userId, workspaceId);
  // I send 204 because the delete succeeded and there is no response body.
  res.status(204).end();
});
