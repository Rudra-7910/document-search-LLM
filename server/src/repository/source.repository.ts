import type { Prisma } from "../generated/prisma/client.js";
import { db } from "../lib/db.js";
import { NotFoundError } from "../types/app-errors.js";
import {
  sourceTypeToPrisma,
  type CreateSourceRequest,
  type ImportedSource,
} from "../validators/source.validator.js";

// I leave large text out of the list and load it when opening a source.
const sourceSelect = {
  id: true,
  workspaceId: true,
  notebookId: true,
  title: true,
  type: true,
  url: true,
  status: true,
  indexingProgress: true,
  errorMessage: true,
  createdAt: true,
  updatedAt: true,
} as const satisfies Prisma.SourceSelect;

export type SourceRecord = Prisma.SourceGetPayload<{ select: typeof sourceSelect }>;

// I check membership even when the workspace has no sources yet.
export async function listSources(userId: string, workspaceId: string) {
  const workspace = await db.workspace.findFirst({
    where: { id: workspaceId, memberships: { some: { userId } } },
    select: {
      sources: {
        where: { deletedAt: null, notebook: { workspaceId, deletedAt: null } },
        select: sourceSelect,
        orderBy: { createdAt: "desc" },
      },
    },
  });
  return workspace?.sources;
}

// I check membership in the source's workspace before returning its content.
export async function getSource(userId: string, sourceId: string) {
  return db.source.findFirst({
    where: {
      id: sourceId,
      deletedAt: null,
      notebook: { deletedAt: null },
      workspace: { memberships: { some: { userId } } },
    },
    select: { ...sourceSelect, rawContent: true },
  });
}

// I use the same ownership rule when adding and deleting sources.
function ownedWorkspace(userId: string) {
  return { memberships: { some: { userId, role: "OWNER" } } };
}

// Check access before spending credits on an external import.
export async function findImportNotebook(userId: string, workspaceId: string, notebookId: string) {
  return db.notebook.findFirst({
    where: {
      id: notebookId,
      workspaceId,
      deletedAt: null,
      archivedAt: null,
      workspace: ownedWorkspace(userId),
    },
    select: { id: true },
  });
}

export async function createSource(
  userId: string,
  data: CreateSourceRequest | ImportedSource,
  title: string,
) {
  let metadata;
  if (data.type === "YouTube") metadata = { videoId: data.videoId, language: data.language };
  if (data.type === "URL" && !data.title) metadata = { usePageTitle: true };
  const file = "file" in data ? data.file : undefined;
  if (file) metadata = { cloudinaryPublicId: file.publicId };

  // Both connections must match, so a notebook from another workspace cannot be used.
  return db.source.create({
    data: {
      workspace: { connect: { id: data.workspaceId, ...ownedWorkspace(userId) } },
      notebook: {
        connect: {
          id: data.notebookId,
          workspaceId: data.workspaceId,
          deletedAt: null,
          archivedAt: null,
        },
      },
      title,
      type: sourceTypeToPrisma[data.type],
      status: "INDEXING",
      stage: "queued",
      url: "url" in data ? data.url : null,
      sizeBytes: file?.sizeBytes,
      contentType: file ? "application/pdf" : undefined,
      rawContent: "content" in data ? data.content : null,
      metadataJson: metadata,
    },
    select: { ...sourceSelect, rawContent: true },
  });
}

// Jobs can run after a source was deleted or a previous attempt already finished.
export function getSourceForIndexing(sourceId: string) {
  return db.source.findFirst({
    where: { id: sourceId, deletedAt: null, status: "INDEXING" },
    select: {
      ...sourceSelect,
      rawContent: true,
      metadataJson: true,
      _count: { select: { chunks: true } },
    },
  });
}

export function recordBatchProgress(sourceId: string, progress: number) {
  return db.source.updateMany({
    where: { id: sourceId, deletedAt: null, status: "INDEXING" },
    data: { indexingProgress: progress },
  });
}

export function finishIndexing(sourceId: string) {
  return db.source.updateMany({
    where: { id: sourceId, deletedAt: null, status: "INDEXING" },
    data: { status: "READY", stage: "ready", indexingProgress: 100 },
  });
}

export async function isSourceReady(sourceId: string) {
  const source = await db.source.findFirst({
    where: { id: sourceId, deletedAt: null, status: "READY" },
    select: { id: true },
  });
  return source !== null;
}

export async function failIndexing(sourceId: string, errorMessage: string) {
  const [source] = await db.source.updateManyAndReturn({
    where: { id: sourceId, deletedAt: null, status: "INDEXING" },
    data: { status: "ERROR", stage: "failed", errorMessage },
    select: { workspaceId: true },
  });
  return source;
}

// I mark sources as deleted so they disappear from reads without erasing their data.
function deletableSources(userId: string) {
  return { deletedAt: null, notebook: { deletedAt: null }, workspace: ownedWorkspace(userId) };
}

export async function deleteSource(userId: string, sourceId: string) {
  const [source] = await db.source.updateManyAndReturn({
    where: { id: sourceId, ...deletableSources(userId) },
    data: { deletedAt: new Date() },
    select: { workspaceId: true },
  });
  return source;
}

export async function bulkDeleteSources(userId: string, workspaceId: string, sourceIds: string[]) {
  return db.$transaction(async (tx) => {
    const { count } = await tx.source.updateMany({
      where: { workspaceId, id: { in: sourceIds }, ...deletableSources(userId) },
      data: { deletedAt: new Date() },
    });

    // Throwing inside the transaction rolls back the whole batch if any ID failed.
    if (count !== sourceIds.length) throw new NotFoundError("One or more sources not found");
    return count;
  });
}
