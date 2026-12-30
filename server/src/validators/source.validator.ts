import { z } from "zod";
import type { IndexingStatus, SourceType } from "../generated/prisma/enums.js";
import { notebookIdParamSchema, workspaceIdParamSchema } from "./workspace.validator.js";

// I accept only these four source types. The server tracks processing status separately.
export const sourceTypeSchema = z.enum(["PDF", "MarkDown", "URL", "Text"]);
export const SourceStatusSchema = z.enum(["Pending", "Processing", "Ready", "Failed"]);

// I check that the source ID in the URL is a UUID.
export const sourceIdParamSchema = z.object({
  sourceId: z.uuid("Invalid source ID"),
});

// I reject blank content but keep indentation and line breaks in Markdown.
const contentSchema = z.string()
  .max(500_000, "Content exceeds 500,000 characters")
  .regex(/\S/, "Content is required");

// I accept HTTP and HTTPS links for web pages and PDFs.
const linkSchema = z.url("Invalid URL")
  .regex(/^https?:\/\/[^/\\]/i, "Use http:// or https:// followed by a host");

// I reject extra fields so each source only accepts the data it needs.
export const textSourceSchema = z.strictObject({
  type: z.literal("Text"),
  content: contentSchema,
});

export const MarkDownSourceSchema = z.strictObject({
  type: z.literal("MarkDown"),
  content: contentSchema,
});

export const urlSourceSchema = z.strictObject({
  type: z.literal("URL"),
  url: linkSchema,
});

export const pdfSourceSchema = z.strictObject({
  type: z.literal("PDF"),
  url: linkSchema,
});

// I use the type field to pick the right schema in a single safeParse call.
export const createSourceSchema = z.discriminatedUnion("type", [
  textSourceSchema,
  MarkDownSourceSchema,
  urlSourceSchema,
  pdfSourceSchema,
]);

export type CreateSourceInput = z.infer<typeof createSourceSchema>;
export type SourceIdParam = z.infer<typeof sourceIdParamSchema>;

// I also need to know which notebook and workspace will hold the new source.
const sourceFields = {
  workspaceId: workspaceIdParamSchema.shape.workspaceId,
  notebookId: notebookIdParamSchema.shape.notebookId,
  title: z.string().trim().min(1).optional(),
};

// I extend each source schema with the fields needed to save it.
export const createSourceRequestSchema = z.discriminatedUnion("type", [
  textSourceSchema.extend(sourceFields),
  MarkDownSourceSchema.extend(sourceFields),
  urlSourceSchema.extend(sourceFields),
  pdfSourceSchema.extend(sourceFields),
]);

// I require an explicit list of IDs from one workspace for a bulk delete.
export const bulkDeleteSourcesSchema = z.strictObject({
  workspaceId: workspaceIdParamSchema.shape.workspaceId,
  sourceIds: z.array(sourceIdParamSchema.shape.sourceId).min(1).max(100),
});

export type CreateSourceRequest = z.infer<typeof createSourceRequestSchema>;
export type BulkDeleteSourcesInput = z.infer<typeof bulkDeleteSourcesSchema>;

// I map the API labels to the enum values Prisma expects when saving a source.
export const sourceTypeToPrisma = {
  PDF: "PDF",
  MarkDown: "MARKDOWN",
  URL: "WEBPAGE",
  Text: "TEXT",
} as const satisfies Record<z.infer<typeof sourceTypeSchema>, SourceType>;

export const sourceStatusToPrisma = {
  Pending: "UPLOADING",
  Processing: "INDEXING",
  Ready: "READY",
  Failed: "ERROR",
} as const satisfies Record<z.infer<typeof SourceStatusSchema>, IndexingStatus>;
