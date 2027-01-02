import { z } from "zod";
import type { IndexingStatus, SourceType } from "../generated/prisma/enums.js";
import { notebookIdParamSchema, workspaceIdParamSchema } from "./workspace.validator.js";

// YouTube sources are created through the transcript import route.
export const sourceTypeSchema = z.enum(["PDF", "MarkDown", "URL", "Text", "YouTube"]);
export const SourceStatusSchema = z.enum(["Pending", "Processing", "Ready", "Failed"]);

// I check that the source ID in the URL is a UUID.
export const sourceIdParamSchema = z.object({
  sourceId: z.uuid("Invalid source ID"),
});

// I reject blank content but keep indentation and line breaks in Markdown.
export const contentSchema = z.string()
  .max(500_000, "Content exceeds 500,000 characters")
  .regex(/\S/, "Content is required");

// I accept HTTP and HTTPS links for web pages and PDFs.
export const linkSchema = z.url("Invalid URL")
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

// Import routes get workspaceId from the path and decide the source type themselves.
export const importWebsiteSchema = z.strictObject({
  notebookId: sourceFields.notebookId,
  url: linkSchema,
  title: sourceFields.title,
});

// Multer puts the PDF in req.file, leaving only these fields in req.body.
export const importPdfSchema = importWebsiteSchema.omit({ url: true });
export type ImportPdfInput = z.infer<typeof importPdfSchema>;

// Extract the video ID from a validated link, including short and embedded links.
function getYouTubeVideoId(url: string) {
  const { hostname, pathname, searchParams } = new URL(url);
  const [, path, id] = pathname.split("/");
  if (hostname === "youtu.be") return path;
  if (!["youtube.com", "www.youtube.com", "m.youtube.com", "music.youtube.com"].includes(hostname)) {
    return "";
  }
  if (path === "watch") return searchParams.get("v") ?? "";
  if (["shorts", "embed", "live"].includes(path)) return id ?? "";
  return "";
}

export const importYouTubeSchema = importWebsiteSchema
  .extend({ language: z.string().trim().min(1).max(35).optional() })
  .transform((input) => ({ ...input, videoId: getYouTubeVideoId(input.url) }))
  .refine((input) => /^[a-zA-Z0-9_-]{11}$/.test(input.videoId), {
    path: ["url"],
    message: "Enter a valid YouTube video link",
  });

export type ImportWebsiteInput = z.infer<typeof importWebsiteSchema>;
export type ImportYouTubeInput = z.infer<typeof importYouTubeSchema>;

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

// Keep import options in Postgres so the background job only needs a source ID.
export type ImportedSource =
  | (ImportYouTubeInput & { workspaceId: string; type: "YouTube" })
  | (ImportPdfInput & {
      workspaceId: string;
      type: "PDF";
      file: { publicId: string; sizeBytes: number; name: string };
    });

// I map the API labels to the enum values Prisma expects when saving a source.
export const sourceTypeToPrisma = {
  PDF: "PDF",
  MarkDown: "MARKDOWN",
  URL: "WEBPAGE",
  Text: "TEXT",
  YouTube: "YOUTUBE",
} as const satisfies Record<z.infer<typeof sourceTypeSchema>, SourceType>;

export const sourceStatusToPrisma = {
  Pending: "UPLOADING",
  Processing: "INDEXING",
  Ready: "READY",
  Failed: "ERROR",
} as const satisfies Record<z.infer<typeof SourceStatusSchema>, IndexingStatus>;
