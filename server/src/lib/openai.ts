import "dotenv/config";
import { OpenAI } from "openai";
import { AI_POLICY } from "./ai-policy.js";

let client: OpenAI | undefined;

function getClient() {
  if (!client) {
    client = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY,
      baseURL: process.env.OPENAI_API_BASE_URL || undefined,
    });
  }

  return client;
}

// Embed a batch in one request and keep the vectors in the same order as the chunks.
export async function embedTexts(texts: string[]): Promise<number[][]> {
  if (!texts.length) return [];
  const response = await getClient().embeddings.create({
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

export type HistoryMessage = { role: "USER" | "ASSISTANT"; content: string };

export async function completeChat(
  instructions: string,
  history: HistoryMessage[],
  prompt: string,
  maxTokens: number = AI_POLICY.chat.maxOutputTokens,
) {
  const response = await getClient().chat.completions.create({
    model: AI_POLICY.chat.model,
    reasoning_effort: AI_POLICY.chat.reasoningEffort,
    max_completion_tokens: maxTokens,
    messages: [
      { role: "system", content: instructions },
      ...history.map((message) => ({
        role: message.role === "USER" ? "user" as const : "assistant" as const,
        content: message.content,
      })),
      { role: "user", content: prompt },
    ],
  });
  const text = response.choices[0]?.message.content?.trim();
  if (!text) throw new Error("The chat model returned no text.");
  return {
    text,
    model: response.model,
    promptTokens: response.usage?.prompt_tokens ?? 0,
    completionTokens: response.usage?.completion_tokens ?? 0,
  };
}
