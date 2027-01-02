// Number of values in each embedding vector.
export const EMBEDDING_DIMENSIONS = 1536;

/** Shared AI defaults for Notebook LLM. Keep API keys in server/.env. */
export const AI_POLICY = {
  chat: {
    model: "gpt-5.4-mini",
    reasoningEffort: "none",
    maxOutputTokens: 2048,
    maxHistoryMessages: 10,
  },

  // Use the same model and dimensions for source chunks and search queries.
  embedding: {
    model: "text-embedding-3-small",
    dimensions: EMBEDDING_DIMENSIONS,
    batchSize: 64, // Number of chunks per embedding request.
  },

  chunking: {
    chunkSize: 1000, // Characters per chunk.
    overlapPercent: 10, // Up to 100 characters with the default size.
  },

  retrieval: {
    candidates: 24, // Each retriever gets its own shortlist before fusion.
    topK: 5, // Number of matching chunks to include in the chat context.
  },
} as const;
