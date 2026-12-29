import { z } from "zod";

export const NOTEBOOK_COLORS = [
  "indigo", "green", "blue", "orange", "purple", "pink", "teal",
] as const;

export const SOURCE_TYPES = [
  "youtube", "pdf", "webpage", "text", "markdown", "srt", "vtt",
] as const;

// Workspaces
export const createWorkspaceSchema = z.object({
  name: z.string().trim().min(1, "Workspace name is required"),
  slug: z.string().trim().min(1, "Workspace slug is required"),
});

export const updateWorkspaceSchema = createWorkspaceSchema.partial().refine(
  (data) => Object.keys(data).length > 0,
  { message: "At least one field is required" },
);

export const workspaceIdParamSchema = z.object({
  workspaceId: z.string().trim().min(1),
});

export type CreateWorkspaceInput = z.infer<typeof createWorkspaceSchema>;
export type UpdateWorkspaceInput = z.infer<typeof updateWorkspaceSchema>;
export type WorkspaceIdParam = z.infer<typeof workspaceIdParamSchema>;

// Notebooks
const titleSchema = z.string().trim().min(1, "Title is required").max(100, "Title is too long");

export const createNotebookSchema = z.object({
  title: titleSchema,
  description: z.string().trim().max(500, "Description is too long").optional(),
  color: z.enum(NOTEBOOK_COLORS).optional(),
  icon: z.string().trim().optional(),
});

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

// Sources and uploads
export const createSourceSchema = z.object({
  type: z.enum(SOURCE_TYPES).optional(),
  title: z.string().trim().optional(),
  url: z.url("Invalid URL format").optional(),
  content: z.string().max(500_000, "Content exceeds 500,000 characters").optional(),
});

export const uploadIntentSchema = z.object({
  filename: z.string().trim().min(1, "Filename is required").max(255),
  contentType: z.string().trim().min(1).max(200).optional(),
});

export type CreateSourceInput = z.infer<typeof createSourceSchema>;
export type UploadIntentInput = z.infer<typeof uploadIntentSchema>;

// Conversations and chat
export const createConversationSchema = z.object({
  title: titleSchema.optional(),
});

export const chatStreamSchema = z.object({
  message: z.string().trim()
    .min(1, "Message cannot be empty")
    .max(10_000, "Message is too long (max 10,000 characters)"),
  conversationId: z.uuid("Invalid conversation ID").optional(),
  regenerate: z.boolean().optional(),
});

export type CreateConversationInput = z.infer<typeof createConversationSchema>;
export type ChatStreamInput = z.infer<typeof chatStreamSchema>;

// Pagination
function parsePositiveInt(value: string | undefined, fallback: number) {
  if (!value || !/^\d+$/.test(value)) return fallback;
  const number = Number(value);
  return Number.isSafeInteger(number) && number > 0 ? number : fallback;
}

const limitSchema = z.string().optional().transform(
  (value) => Math.min(parsePositiveInt(value, 20), 100),
);

export const paginationQuerySchema = z.object({
  page: z.string().optional().transform((value) => parsePositiveInt(value, 1)),
  limit: limitSchema,
});

export const cursorPaginationQuerySchema = z.object({
  cursor: z.string().optional(),
  limit: limitSchema,
});

export type PaginationQuery = z.infer<typeof paginationQuerySchema>;
export type CursorPaginationQuery = z.infer<typeof cursorPaginationQuerySchema>;
