import { createHash } from "node:crypto";
import { AI_POLICY } from "../lib/ai-policy.js";
import { db } from "../lib/db.js";
import type { SourceChunk } from "../lib/pinecone.js";
import type { SourceRecord } from "./source.repository.js";

// Commit the extracted text and its chunks together before embedding starts.
export async function saveSourceChunks(
  source: SourceRecord,
  text: string,
  chunks: SourceChunk[],
  pageCount?: number,
  title?: string,
) {
  const rows = chunks.map((chunk) => ({
    workspaceId: source.workspaceId,
    notebookId: source.notebookId,
    text: chunk.text,
    textHash: createHash("sha256").update(chunk.text).digest("hex"),
    chunkIndex: chunk.chunkIndex,
    pageNumber: chunk.pageNumber,
    // The existing column holds the same Pinecone ID on every retry.
    qdrantPointId: `${source.id}:${chunk.chunkIndex}`,
    embeddingModel: AI_POLICY.embedding.model,
  }));

  await db.source.update({
    where: { id: source.id, deletedAt: null, status: "INDEXING" },
    data: {
      title,
      rawContent: text,
      pageCount,
      stage: "embedding",
      chunks: { createMany: { data: rows, skipDuplicates: true } },
    },
    select: { id: true },
  });
}

// Each Inngest step loads just its own batch, even after a restart.
export function getChunkBatch(sourceId: string, offset: number, limit: number) {
  return db.source.findFirst({
    where: { id: sourceId, deletedAt: null, status: "INDEXING" },
    select: {
      id: true,
      workspaceId: true,
      notebookId: true,
      chunks: {
        where: { chunkIndex: { gte: offset, lt: offset + limit } },
        orderBy: { chunkIndex: "asc" },
        select: { text: true, chunkIndex: true, qdrantPointId: true },
      },
    },
  });
}
