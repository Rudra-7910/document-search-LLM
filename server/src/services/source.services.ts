import { Prisma } from "../generated/prisma/client.js";
import { scrapeUrl } from "../lib/firecrawl.js";
import { getYoutubeTranscript } from "../lib/youtube.js";
import * as sourceRepository from "../repository/source.repository.js";
import { AppError, NotFoundError } from "../types/app-errors.js";
import {
  contentSchema,
  SourceStatusSchema,
  sourceStatusToPrisma,
  sourceTypeSchema,
  sourceTypeToPrisma,
  type BulkDeleteSourcesInput,
  type CreateSourceRequest,
  type ImportedSource,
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

// Prisma needs a title. I use the website name or first line when the user leaves it out.
export async function createSourceForUser(userId: string, data: CreateSourceRequest | ImportedSource) {
  const title = data.title ?? ("url" in data
    ? new URL(data.url).hostname
    : data.content.trim().slice(0, 100).split("\n")[0].trim());

  try {
    const source = await sourceRepository.createSource(userId, data, title);
    return formatSource(source);
  } catch (error) {
    // A failed connection means the workspace or notebook was unavailable to this user.
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
      throw new NotFoundError("Workspace or notebook not found");
    }
    throw error;
  }
}

async function requireImportAccess(userId: string, workspaceId: string, notebookId: string) {
  const notebook = await sourceRepository.findImportNotebook(userId, workspaceId, notebookId);
  if (!notebook) throw new NotFoundError("Workspace or notebook not found");
}

export async function importWebsiteSource(
  workspaceId: string,
  userId: string,
  input: ImportWebsiteInput,
) {
  await requireImportAccess(userId, workspaceId, input.notebookId);

  const page = await scrapeUrl(input.url).catch((error) => {
    if (error instanceof AppError) throw error;
    throw new AppError(502, "Could not import this website");
  });

  return createSourceForUser(userId, {
    workspaceId,
    notebookId: input.notebookId,
    type: "URL",
    url: input.url,
    title: input.title || page.metadata?.title?.trim() || undefined,
    content: contentSchema.parse(page.text),
  });
}

export async function importYouTubeSource(
  workspaceId: string,
  userId: string,
  input: ImportYouTubeInput,
) {
  await requireImportAccess(userId, workspaceId, input.notebookId);

  const transcript = await getYoutubeTranscript(input.videoId, input.language).catch(() => {
    throw new AppError(502, "Could not import captions for this YouTube video");
  });

  return createSourceForUser(userId, {
    workspaceId,
    notebookId: input.notebookId,
    type: "YouTube",
    url: input.url,
    title: input.title ?? `YouTube video ${input.videoId}`,
    content: contentSchema.parse(transcript.text),
  });
}

export async function deleteSourceForUser(userId: string, sourceId: string) {
  const { count } = await sourceRepository.deleteSource(userId, sourceId);
  if (!count) throw new NotFoundError("Source not found");
}

// I count each ID once, even if the request repeats it.
export async function bulkDeleteSourcesForUser(userId: string, data: BulkDeleteSourcesInput) {
  const sourceIds = [...new Set(data.sourceIds)];
  return sourceRepository.bulkDeleteSources(userId, data.workspaceId, sourceIds);
}
