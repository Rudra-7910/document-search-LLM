import { json, Router, type ErrorRequestHandler } from "express";
import { ZodError } from "zod";
import {
  bulkDeleteSources,
  createSource,
  deleteSource,
  getSource,
  importWebsite,
  importYouTube,
  listSources,
} from "../controllers/sources.controller.js";
import { requireAuth } from "../middleware/requireauth.js";
import { AppError } from "../types/app-errors.js";
import { asyncHandler } from "../utils/async-handler.js";

export const sourcesRouter = Router({ mergeParams: true });

// I verify the session before parsing the body or calling a source controller.
sourcesRouter.use(requireAuth);
sourcesRouter.get("/", asyncHandler(listSources));
// Up to 500,000 characters can take more space when escaped in JSON.
sourcesRouter.post("/", json({ limit: "3mb" }), asyncHandler(createSource));
sourcesRouter.get("/:sourceId", asyncHandler(getSource));
sourcesRouter.post("/bulkdelete", json(), asyncHandler(bulkDeleteSources));
sourcesRouter.delete("/:sourceId", asyncHandler(deleteSource));

// The workspace router already verified the session. Keep its workspaceId.
export const sourceImportsRouter = Router({ mergeParams: true });
sourceImportsRouter.post("/import/website", json(), asyncHandler(importWebsite));
sourceImportsRouter.post("/import/youtube", json(), asyncHandler(importYouTube));

// asyncHandler forwards validation and service errors here.
const handleSourceError: ErrorRequestHandler = (error, req, res, next) => {
  if (error.type === "entity.parse.failed") {
    res.status(400).json({ error: "Invalid JSON body" });
    return;
  }
  if (error.type === "entity.too.large") {
    res.status(413).json({ error: "Request body too large" });
    return;
  }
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
