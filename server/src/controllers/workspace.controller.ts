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

function getSessionUserId(req: Request) {
  const userId = req.session?.user.id;
  if (!userId) throw new UnauthorizedError();
  return userId;
}

function getWorkspaceId(req: Request, res: Response) {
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

export const getWorkspaces = asyncHandler(async (req, res) => {
  const userId = getSessionUserId(req);
  const workspaces = await getWorkspacesForUser(userId);

  res.status(200).json({ workspaces });
});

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

  const workspace = await createWorkspaceForUser(userId, result.data);
  res.status(201).json({ workspace });
});

export const updateWorkspace = asyncHandler(async (req, res) => {
  const userId = getSessionUserId(req);
  const workspaceId = getWorkspaceId(req, res);
  if (!workspaceId) return;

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

export const deleteWorkspace = asyncHandler(async (req, res) => {
  const userId = getSessionUserId(req);
  const workspaceId = getWorkspaceId(req, res);
  if (!workspaceId) return;

  await deleteWorkspaceForUser(userId, workspaceId);
  res.status(204).end();
});
