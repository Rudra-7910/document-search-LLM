import "dotenv/config";
import { Pinecone, type Index, type PineconeRecord } from "@pinecone-database/pinecone";
import { AI_POLICY, EMBEDDING_DIMENSIONS } from "./ai-policy.js";
import { embedText } from "./openai.js";

type Source = { id: string; workspaceId: string; notebookId: string };
export type SourceChunk = { text: string; chunkIndex: number; pageNumber?: number };
export type IndexedChunk = SourceChunk & { vectorId: string };

let index: Index | undefined;

// Check the index once, before spending credits on embeddings.
export async function getPineconeIndex() {
  if (index) return index;
  const apiKey = process.env.PINECONE_API_KEY;
  if (!apiKey) throw new Error("Set PINECONE_API_KEY in server/.env");

  const client = new Pinecone({ apiKey });
  const name = process.env.PINECONE_INDEX || "notebook-llm";
  const info = await client.indexes.describe(name);
  const field = info.schema.fields._values;
  const isDense = field && "type" in field && field.type === "dense_vector";
  if (!info.status.ready || !isDense || field.dimension !== EMBEDDING_DIMENSIONS) {
    throw new Error(`Pinecone index ${name} must be ready for ${EMBEDDING_DIMENSIONS}-dimensional vectors`);
  }

  index = client.index({ host: info.host });
  return index;
}

// Store an already embedded batch in the source's workspace namespace.
export async function upsertSourceChunks(source: Source, chunks: IndexedChunk[], vectors: number[][]) {
  const workspace = (await getPineconeIndex()).namespace(source.workspaceId);
  const records: PineconeRecord[] = chunks.map((chunk, position) => ({
    id: chunk.vectorId,
    values: vectors[position],
    metadata: {
      sourceId: source.id,
      notebookId: source.notebookId,
      chunkIndex: chunk.chunkIndex,
    },
  }));
  await workspace.upsert({ records });
}

// Only search inside the selected notebook in an authorized workspace.
export async function searchChunks(workspaceId: string, notebookId: string, question: string) {
  const workspace = (await getPineconeIndex()).namespace(workspaceId);
  const result = await workspace.query({
    vector: await embedText(question),
    filter: { notebookId: { $eq: notebookId } },
    topK: AI_POLICY.retrieval.topK,
    includeMetadata: true,
  });
  return result.matches;
}

export async function deleteSourceVectors(workspaceId: string, sourceIds: string[]) {
  if (!sourceIds.length) return;
  const workspace = (await getPineconeIndex()).namespace(workspaceId);
  await workspace.deleteMany({ filter: { sourceId: { $in: sourceIds } } });
}

// Called only after the owner has deleted the workspace in Postgres.
export async function deleteWorkspaceVectors(workspaceId: string) {
  if (!workspaceId) throw new Error("A workspace namespace is required");
  const workspace = (await getPineconeIndex()).namespace(workspaceId);
  await workspace.deleteAll();
}
