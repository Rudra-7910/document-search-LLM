import { Prisma } from "../generated/prisma/client.js";
import { removeUploadedFile, uploadFileToCloudinary } from "../lib/cloudinary.js";
import { inngest, sourceCreated } from "../lib/inngest/client.js";
import * as sourceRepository from "../repository/source.repository.js";
import { AppError, NotFoundError } from "../types/app-errors.js";
import { removeVectors } from "./source-processing.service.js";
import {
  SourceStatusSchema,
  sourceStatusToPrisma,
  sourceTypeSchema,
  sourceTypeToPrisma,
  type BulkDeleteSourcesInput,
  type CreateSourceRequest,
  type ImportedSource,
  type ImportPdfInput,
  type ImportWebsiteInput,
  type ImportYouTubeInput,
} from "../validators/source.validator.js";

// I return the same type and status labels the API uses, such as URL and Pending.
function formatSource(source: sourceRepository.SourceRecord & { rawContent?: string | null }) {
  const { rawContent, ...fields } = source;
  const type = sourceTypeSchema.options.find((key) => sourceTypeToPrisma[key] === source.type);
  const status = SourceStatusSchema.options.find((key) => sourceStatusToPrisma[key] === source.status);
  return { ...fields, type: type ?? source.type, status: status ?? source.status, content: rawContent };
}

export async function listSourcesForUser(userId: string, workspaceId: string) {
  const sources = await sourceRepository.listSources(userId, workspaceId);
  if (!sources) throw new NotFoundError("Workspace not found");
  return sources.map(formatSource);
}

export async function getSourceForUser(userId: string, sourceId: string) {
  const source = await sourceRepository.getSource(userId, sourceId);
  if (!source) throw new NotFoundError("Source not found");
  return formatSource(source);
}

// Use a useful default when the user leaves the title empty.
function sourceTitle(data: CreateSourceRequest | ImportedSource) {
  if (data.title) return data.title;
  if ("file" in data) return data.file.name;
  if ("url" in data) return new URL(data.url).hostname;
  return data.content.trim().slice(0, 100).split("\n")[0].trim();
}

export async function createSourceForUser(
  userId: string,
  data: CreateSourceRequest | ImportedSource,
) {
  const source = await sourceRepository.createSource(userId, data, sourceTitle(data)).catch(async (error) => {
    if ("file" in data) {
      await removeUploadedFile(data.file.publicId).catch(() => {
        console.error("Could not clean up the failed PDF upload", data.file.publicId);
      });
    }
    // A failed connection means the workspace or notebook was unavailable to this user.
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
      throw new NotFoundError("Workspace or notebook not found");
    }
    throw error;
  });

  // Wait for Inngest to accept the event. The worker handles extraction and embedding.
  try {
    await inngest.send(sourceCreated.create({ sourceId: source.id }));
  } catch {
    const message = "Could not queue source processing. Check the Inngest server.";
    await sourceRepository.failIndexing(source.id, message);
    throw new AppError(503, message);
  }
  return formatSource(source);
}

export async function importPdfSource(
  workspaceId: string,
  userId: string,
  input: ImportPdfInput,
  file: Express.Multer.File,
) {
  const uploaded = await uploadFileToCloudinary(file).catch((error) => {
    if (error instanceof AppError) throw error;
    throw new AppError(502, "Could not upload the PDF to Cloudinary. Please try again.");
  });

  // Store the private file ID so the worker can download it after this request ends.
  return createSourceForUser(userId, {
    ...input,
    workspaceId,
    type: "PDF",
    file: { publicId: uploaded.publicId, sizeBytes: uploaded.sizeBytes, name: file.originalname },
  });
}

export async function importWebsiteSource(
  workspaceId: string,
  userId: string,
  input: ImportWebsiteInput,
) {
  return createSourceForUser(userId, { ...input, workspaceId, type: "URL" });
}

export async function importYouTubeSource(
  workspaceId: string,
  userId: string,
  input: ImportYouTubeInput,
) {
  return createSourceForUser(userId, {
    ...input,
    workspaceId,
    type: "YouTube",
    title: input.title ?? `YouTube video ${input.videoId}`,
  });
}

export async function deleteSourceForUser(userId: string, sourceId: string) {
  const source = await sourceRepository.deleteSource(userId, sourceId);
  if (!source) throw new NotFoundError("Source not found");
  await removeVectors(source.workspaceId, [sourceId]);
}

// I count each ID once, even if the request repeats it.
export async function bulkDeleteSourcesForUser(userId: string, data: BulkDeleteSourcesInput) {
  const sourceIds = [...new Set(data.sourceIds)];
  const count = await sourceRepository.bulkDeleteSources(userId, data.workspaceId, sourceIds);
  await removeVectors(data.workspaceId, sourceIds);
  return count;
}
