export type SourceType = "Text" | "MarkDown" | "URL" | "PDF";

export type SourceInput = {
  notebookId: string;
  title?: string;
  type: SourceType;
  content?: string;
  url?: string;
};

export type Source = {
  id: string;
  workspaceId: string;
  notebookId: string;
  title: string;
  type: SourceType;
  status: string;
  createdAt: string;
  url: string | null;
  // Only the single-source endpoint includes the original text.
  content?: string | null;
};
