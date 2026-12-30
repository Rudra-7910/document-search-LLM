import { z } from "zod";

// I keep the allowed values in these lists so Zod can check colors and source types.
export const NOTEBOOK_COLORS = [
  "indigo", "green", "blue", "orange", "purple", "pink", "teal",
] as const;

export const SOURCE_TYPES = [
  "youtube", "pdf", "webpage", "text", "markdown", "srt", "vtt",
] as const;

// I trim spaces before checking that the workspace name and slug have text.
export const createWorkspaceSchema = z.object({
  name: z.string().trim().min(1, "Workspace name is required"),
  slug: z.string().trim().min(1, "Workspace slug is required"),
});

// I use partial() to allow either field and refine() to reject an empty update.
export const updateWorkspaceSchema = createWorkspaceSchema.partial().refine(
  (data) => Object.keys(data).length > 0,
  { message: "At least one field is required" },
);

// I check that the workspace ID in the URL is a non-empty string.
export const workspaceIdParamSchema = z.object({
  workspaceId: z.string().trim().min(1),
});

// I use z.infer to get TypeScript types directly from the validation rules.
export type CreateWorkspaceInput = z.infer<typeof createWorkspaceSchema>;
export type UpdateWorkspaceInput = z.infer<typeof updateWorkspaceSchema>;
export type WorkspaceIdParam = z.infer<typeof workspaceIdParamSchema>;

// I reuse the same title rules for notebooks and conversations.
const titleSchema = z.string().trim().min(1, "Title is required").max(100, "Title is too long");

// I require only a title when creating a notebook.
export const createNotebookSchema = z.object({
  title: titleSchema,
  description: z.string().trim().max(500, "Description is too long").optional(),
  color: z.enum(NOTEBOOK_COLORS).optional(),
  icon: z.string().trim().optional(),
});

// I allow changes to individual notebook fields as long as at least one is provided.
export const updateNotebookSchema = createNotebookSchema.partial().refine(
  (data) => Object.keys(data).length > 0,
  { message: "At least one field is required" },
);

export const notebookIdParamSchema = z.object({
  notebookId: z.string().trim().min(1),
});

export type CreateNotebookInput = z.infer<typeof createNotebookSchema>;
export type UpdateNotebookInput = z.infer<typeof updateNotebookSchema>;
export type NotebookIdParam = z.infer<typeof notebookIdParamSchema>;

// I check the URL and text length when the user includes them in a source.
export const createSourceSchema = z.object({
  type: z.enum(SOURCE_TYPES).optional(),
  title: z.string().trim().optional(),
  url: z.url("Invalid URL format").optional(),
  content: z.string().max(500_000, "Content exceeds 500,000 characters").optional(),
});

// I check the file details before the upload starts.
export const uploadIntentSchema = z.object({
  filename: z.string().trim().min(1, "Filename is required").max(255),
  contentType: z.string().trim().min(1).max(200).optional(),
});

export type CreateSourceInput = z.infer<typeof createSourceSchema>;
export type UploadIntentInput = z.infer<typeof uploadIntentSchema>;

// I allow a conversation to start without a title.
export const createConversationSchema = z.object({
  title: titleSchema.optional(),
});

// I reject blank messages and check the conversation ID if one was sent.
export const chatStreamSchema = z.object({
  message: z.string().trim()
    .min(1, "Message cannot be empty")
    .max(10_000, "Message is too long (max 10,000 characters)"),
  conversationId: z.uuid("Invalid conversation ID").optional(),
  regenerate: z.boolean().optional(),
});

export type CreateConversationInput = z.infer<typeof createConversationSchema>;
export type ChatStreamInput = z.infer<typeof chatStreamSchema>;

// Query parameters arrive as strings. I use the fallback for missing or invalid numbers.
function parsePositiveInt(value: string | undefined, fallback: number) {
  if (!value || !/^\d+$/.test(value)) return fallback;
  const number = Number(value);
  return Number.isSafeInteger(number) && number > 0 ? number : fallback;
}

// I default to 20 results and cap each request at 100.
const limitSchema = z.string().optional().transform(
  (value) => Math.min(parsePositiveInt(value, 20), 100),
);

// I start at page 1 when the user leaves out the page number.
export const paginationQuerySchema = z.object({
  page: z.string().optional().transform((value) => parsePositiveInt(value, 1)),
  limit: limitSchema,
});

// A cursor tells me where to continue after the previous batch of results.
export const cursorPaginationQuerySchema = z.object({
  cursor: z.string().optional(),
  limit: limitSchema,
});

export type PaginationQuery = z.infer<typeof paginationQuerySchema>;
export type CursorPaginationQuery = z.infer<typeof cursorPaginationQuerySchema>;
