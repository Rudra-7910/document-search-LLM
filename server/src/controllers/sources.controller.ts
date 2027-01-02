import type { Request, Response } from "express";
import {
  bulkDeleteSourcesForUser,
  createSourceForUser,
  deleteSourceForUser,
  getSourceForUser,
  importPdfSource,
  importWebsiteSource,
  importYouTubeSource,
  listSourcesForUser,
} from "../services/source.services.js";

import { AppError, UnauthorizedError } from "../types/app-errors.js";
import {
  bulkDeleteSourcesSchema,
  createSourceRequestSchema,
  importPdfSchema,
  importWebsiteSchema,
  importYouTubeSchema,
  sourceIdParamSchema,
} from "../validators/source.validator.js";
import { workspaceIdParamSchema } from "../validators/workspace.validator.js";

// I get the user ID from the verified session on every request.
function getSessionUserId(req: Request) {
  const userId = req.session?.user.id;
  if (!userId) throw new UnauthorizedError();
  return userId;
}

// I read the workspace from GET /api/sources?workspaceId=...
export async function listSources(req: Request, res: Response) {
  const userId = getSessionUserId(req);
  const { workspaceId } = workspaceIdParamSchema.parse(req.query);
  const sources = await listSourcesForUser(userId, workspaceId);
  res.status(200).json({ sources });
}

// I validate the source type and its required fields before saving anything.
export async function createSource(req: Request, res: Response) {
  const userId = getSessionUserId(req);
  const data = createSourceRequestSchema.parse(req.body);
  const source = await createSourceForUser(userId, data);
  res.status(201).json({ source });
}

// The URL supplies the workspace, and the body selects a notebook inside it.
export async function importPdf(req: Request, res: Response) {
  const { workspaceId } = workspaceIdParamSchema.parse(req.params);
  const input = importPdfSchema.parse(req.body);
  if (!req.file) throw new AppError(400, "Choose a PDF file.");
  const source = await importPdfSource(workspaceId, getSessionUserId(req), input, req.file);
  res.status(201).json(source);
}

export async function importWebsite(req: Request, res: Response) {
  const { workspaceId } = workspaceIdParamSchema.parse(req.params);
  const input = importWebsiteSchema.parse(req.body);
  const source = await importWebsiteSource(workspaceId, getSessionUserId(req), input);
  res.status(201).json(source);
}

export async function importYouTube(req: Request, res: Response) {
  const { workspaceId } = workspaceIdParamSchema.parse(req.params);
  const input = importYouTubeSchema.parse(req.body);
  const source = await importYouTubeSource(workspaceId, getSessionUserId(req), input);
  res.status(201).json(source);
}

// I read the source ID from the URL and ask for its full content.
export async function getSource(req: Request, res: Response) {
  const userId = getSessionUserId(req);
  const { sourceId } = sourceIdParamSchema.parse(req.params);
  const source = await getSourceForUser(userId, sourceId);
  res.status(200).json({ source });
}

// I return the number of sources removed from this workspace.
export async function bulkDeleteSources(req: Request, res: Response) {
  const userId = getSessionUserId(req);
  const data = bulkDeleteSourcesSchema.parse(req.body);
  const deletedCount = await bulkDeleteSourcesForUser(userId, data);
  res.status(200).json({ deletedCount });
}

// I send an empty 204 response after deleting one source.
export async function deleteSource(req: Request, res: Response) {
  const userId = getSessionUserId(req);
  const { sourceId } = sourceIdParamSchema.parse(req.params);
  await deleteSourceForUser(userId, sourceId);
  res.status(204).end();
}
