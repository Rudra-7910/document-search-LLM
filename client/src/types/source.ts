export type SourceType = "Text" | "MarkDown" | "URL" | "PDF" | "YouTube";

export type SourceInput = {
  notebookId: string;
  title?: string;
  type: SourceType;
  content?: string;
  url?: string;
  file?: File;
  language?: string;
};

export type Source = {
  id: string;
  workspaceId: string;
  notebookId: string;
  title: string;
  type: SourceType;
  status: "Pending" | "Processing" | "Ready" | "Failed";
  indexingProgress: number;
  errorMessage: string | null;
  createdAt: string;
  url: string | null;
  // Only the single-source endpoint includes the original text.
  content?: string | null;
};
