import { Prisma } from "../generated/prisma/client.js";
import * as sourceRepository from "../repository/source.repository.js";
import { NotFoundError } from "../types/app-errors.js";
import {
  SourceStatusSchema,
  sourceStatusToPrisma,
  sourceTypeSchema,
  sourceTypeToPrisma,
  type BulkDeleteSourcesInput,
  type CreateSourceRequest,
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
export async function createSourceForUser(userId: string, data: CreateSourceRequest) {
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

export async function deleteSourceForUser(userId: string, sourceId: string) {
  const { count } = await sourceRepository.deleteSource(userId, sourceId);
  if (!count) throw new NotFoundError("Source not found");
}

// I count each ID once, even if the request repeats it.
export async function bulkDeleteSourcesForUser(userId: string, data: BulkDeleteSourcesInput) {
  const sourceIds = [...new Set(data.sourceIds)];
  return sourceRepository.bulkDeleteSources(userId, data.workspaceId, sourceIds);
}
