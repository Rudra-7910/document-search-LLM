import { Router, type ErrorRequestHandler } from "express";
import { ZodError } from "zod";
import {
  bulkDeleteSources,
  createSource,
  deleteSource,
  getSource,
  importPdf,
  importWebsite,
  importYouTube,
  listSources,
} from "../controllers/sources.controller.js";
import { requireAuth } from "../middleware/requireauth.js";
import { requireImportAccess } from "../middleware/requireImportAccess.js";
import { uploadPdf } from "../middleware/upload.js";
import { AppError } from "../types/app-errors.js";
import { asyncHandler } from "../utils/async-handler.js";

export const sourcesRouter = Router({ mergeParams: true });

// I verify the session before calling a source controller.
sourcesRouter.use(requireAuth);
sourcesRouter.get("/", asyncHandler(listSources));
sourcesRouter.post("/", asyncHandler(createSource));
sourcesRouter.get("/:sourceId", asyncHandler(getSource));
sourcesRouter.post("/bulkdelete", asyncHandler(bulkDeleteSources));
sourcesRouter.delete("/:sourceId", asyncHandler(deleteSource));

// The workspace router already verified the session. Keep its workspaceId.
export const sourceImportsRouter = Router({ mergeParams: true });

sourceImportsRouter.post("/import/pdf", uploadPdf, requireImportAccess, asyncHandler(importPdf));
sourceImportsRouter.post("/import/website", requireImportAccess, asyncHandler(importWebsite));
sourceImportsRouter.post("/import/youtube", requireImportAccess, asyncHandler(importYouTube));

// asyncHandler forwards validation and service errors here.
const handleSourceError: ErrorRequestHandler = (error, req, res, next) => {
  if (error instanceof ZodError) {
    res.status(400).json({ error: "Invalid source request", issues: error.issues });
    return;
  }
  if (error instanceof AppError) {
    res.status(error.statusCode).json({ error: error.message });
    return;
  }
  next(error);
};

sourcesRouter.use(handleSourceError);
sourceImportsRouter.use(handleSourceError);
