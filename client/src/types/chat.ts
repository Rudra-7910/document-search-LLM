export type ChatSummary = { id: string; title: string; updatedAt: string };

export type Citation = {
  chunkId: string;
  sourceId: string;
  title: string;
  snippet: string;
  page: number | null;
};

export type ChatMessage = {
  id: string;
  role: "USER" | "ASSISTANT";
  content: string;
  sources: string[] | null;
  citations: Citation[];
};

export type Conversation = ChatSummary & { messages: ChatMessage[] };

export type Question = {
  message: string;
  conversationId?: string;
  sourceIds?: string[];
};
