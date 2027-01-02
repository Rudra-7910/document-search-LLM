import "dotenv/config";
import { Pinecone, type Index } from "@pinecone-database/pinecone";
import { AI_POLICY, EMBEDDING_DIMENSIONS } from "./ai-policy.js";

export const indexName = process.env.PINECONE_INDEX || "notebook-llm-hybrid";
let index: Index | undefined;

export async function getPineconeIndex() {
  if (index) return index;
  const client = new Pinecone();
  const info = await client.indexes.describe(indexName);
  const { embedding, text } = info.schema.fields;
  if (!info.status.ready || !embedding || !("type" in embedding) || embedding.type !== "dense_vector" ||
      embedding.dimension !== EMBEDDING_DIMENSIONS || !text || !("fullTextSearch" in text) || !text.fullTextSearch) {
    throw new Error(`Check the embedding and full-text fields of ${indexName}.`);
  }
  index = client.index({ host: info.host });
  return index;
}

type Scope = { workspaceId: string; notebookId: string };
type Chunk = { text: string; chunkIndex: number; vectorId: string };

// Pinecone builds its inverted index from the text alongside each dense vector.
export async function upsertSourceChunks(source: Scope & { id: string }, chunks: Chunk[], vectors: number[][]) {
  const workspace = (await getPineconeIndex()).namespace(source.workspaceId);
  const documents = chunks.map((chunk, i) => ({
    _id: chunk.vectorId,
    text: chunk.text,
    embedding: vectors[i],
    sourceId: source.id,
    notebookId: source.notebookId,
    chunkIndex: chunk.chunkIndex,
  }));
  const result = await workspace.documents.upsert({ documents });
  if (result.upsertedCount !== documents.length) throw new Error("Incomplete Pinecone upsert");
}

// Both rankings and reciprocal rank fusion run in Pinecone, inside the same namespace.
export async function searchChunks(scope: Scope, sourceIds: string[], question: string, vector: number[]) {
  if (!sourceIds.length) return [];
  const workspace = (await getPineconeIndex()).namespace(scope.workspaceId);
  const result = await workspace.documents.search({
    scoreBy: [
      { type: "dense_vector", field: "embedding", values: vector },
      { type: "text", field: "text", query: question },
    ],
    fusion: { type: "rrf", window: AI_POLICY.retrieval.candidates },
    filter: { notebookId: { $eq: scope.notebookId }, sourceId: { $in: sourceIds } },
    topK: AI_POLICY.retrieval.topK,
  });
  return result.matches.map((match) => ({ id: match._id, score: match._score ?? 0 }));
}

export async function deleteSourceVectors(workspaceId: string, sourceIds: string[]) {
  if (!sourceIds.length) return;
  const workspace = (await getPineconeIndex()).namespace(workspaceId);
  await workspace.documents.delete({ filter: { sourceId: { $in: sourceIds } } });
}

export async function deleteWorkspaceVectors(workspaceId: string) {
  if (!workspaceId) throw new Error("A workspace namespace is required");
  const workspace = (await getPineconeIndex()).namespace(workspaceId);
  await workspace.documents.delete({ deleteAll: true });
}
