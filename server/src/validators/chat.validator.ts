import { z } from "zod";
import { chatStreamSchema, createConversationSchema, notebookIdParamSchema, workspaceIdParamSchema } from "./workspace.validator.js";

export const chatParams = workspaceIdParamSchema.extend(notebookIdParamSchema.shape);
export const conversationParams = chatParams.extend({ conversationId: z.uuid() });
export const renameChatSchema = createConversationSchema.required().strict();

// An omitted source filter searches the entire notebook.
export const askSchema = chatStreamSchema.omit({ regenerate: true }).extend({
  sourceIds: z.array(z.uuid()).min(1).max(100).optional(),
}).strict();

export type AskInput = z.infer<typeof askSchema>;
export type ChatScope = z.infer<typeof chatParams> & { userId: string };
