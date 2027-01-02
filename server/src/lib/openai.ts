import "dotenv/config";
import { OpenAI } from "openai";
import { AI_POLICY } from "./ai-policy.js";

let client: OpenAI | undefined;

// Embed a batch in one request and keep the vectors in the same order as the chunks.
export async function embedTexts(texts: string[]): Promise<number[][]> {
  if (!texts.length) return [];
  if (!client) {
    client = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY,
      baseURL: process.env.OPENAI_API_BASE_URL || undefined,
    });
  }

  const response = await client.embeddings.create({
    model: AI_POLICY.embedding.model,
    dimensions: AI_POLICY.embedding.dimensions,
    input: texts,
    encoding_format: "float",
  });

  const results = response.data.sort((a, b) => a.index - b.index);
  if (results.length !== texts.length || results.some((item, i) =>
    item.index !== i || item.embedding.length !== AI_POLICY.embedding.dimensions
  )) {
    throw new Error("Unexpected embedding count or dimensions from OpenAI");
  }
  return results.map((item) => item.embedding);
}

// Use the same embedding model for a search question.
export async function embedText(text: string): Promise<number[]> {
  const [vector] = await embedTexts([text]);
  return vector;
}
