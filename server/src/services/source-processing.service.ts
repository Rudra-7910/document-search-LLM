import { z } from "zod";
import { AI_POLICY } from "../lib/ai-policy.js";
import { chunkPdfPages, chunkText } from "../lib/chunking.js";
import { downloadPdf } from "../lib/cloudinary.js";
import { extractPdf } from "../lib/pdf.js";
import { scrapeUrl } from "../lib/firecrawl.js";
import { embedTexts } from "../lib/openai.js";
import {
  deleteSourceVectors,
  getPineconeIndex,
  upsertSourceChunks,
  type SourceChunk,
} from "../lib/pinecone.js";
import { getYoutubeTranscript } from "../lib/youtube.js";
import { getChunkBatch, saveSourceChunks } from "../repository/source-chunk.repository.js";
import * as sourceRepository from "../repository/source.repository.js";
import { AppError } from "../types/app-errors.js";
import { contentSchema } from "../validators/source.validator.js";

const transcriptOptions = z.object({ videoId: z.string(), language: z.string().optional() });
const pageOptions = z.object({ usePageTitle: z.boolean().optional() });
const pdfOptions = z.object({ cloudinaryPublicId: z.string().min(1) });

// Firecrawl returns the full text and, for some PDFs, individual pages.
export async function loadWebsite(url: string) {
  const page = await scrapeUrl(url).catch((error) => {
    if (error instanceof AppError) throw error;
    throw new AppError(502, "Could not import this website");
  });

  return {
    title: page.metadata?.title?.trim() || undefined,
    text: contentSchema.parse(page.text),
    pages: page.pages?.map((item) => item.markdown),
  };
}

export async function loadYouTubeTranscript(videoId: string, language?: string) {
  const transcript = await getYoutubeTranscript(videoId, language).catch(() => {
    throw new AppError(502, "Could not import captions for this YouTube video");
  });
  return contentSchema.parse(transcript.text);
}

// Keep PDF page numbers when available. Other sources use plain text chunks.
function chunkSource(text: string, pages?: string[]): SourceChunk[] {
  if (pages?.some((page) => page.trim())) return chunkPdfPages(pages);

  return chunkText(text).map((chunk) => ({
    chunkIndex: chunk.index,
    text: chunk.content,
  }));
}

// The first step saves the chunks in Postgres and returns only their count to Inngest.
export async function prepareSourceChunks(sourceId: string) {
  const source = await sourceRepository.getSourceForIndexing(sourceId);
  if (!source) return 0;
  // The database write may have succeeded just before a step was interrupted.
  if (source._count.chunks) return source._count.chunks;

  // Uploaded PDFs are private. Public PDF links still go through Firecrawl below.
  if (source.type === "PDF" && !source.url) {
    const { cloudinaryPublicId } = pdfOptions.parse(source.metadataJson);
    const buffer = await downloadPdf(cloudinaryPublicId);
    try {
      const pdf = await extractPdf(buffer);
      await saveSourceChunks(source, pdf.text, pdf.chunks, pdf.pageCount);
      return pdf.chunks.length;
    } catch (error) {
      // Retrying a locked or unreadable PDF will produce the same result.
      if (!(error instanceof AppError) || error.statusCode !== 422) throw error;
      await sourceRepository.failIndexing(sourceId, error.message);
      return 0;
    }
  }

  let text = source.rawContent;
  let pages: string[] | undefined;
  let title: string | undefined;

  if (source.type === "YOUTUBE") {
    const options = transcriptOptions.parse(source.metadataJson);
    text = await loadYouTubeTranscript(options.videoId, options.language);
  } else if (!text && source.url) {
    const page = await loadWebsite(source.url);
    text = page.text;
    pages = page.pages;
    const options = pageOptions.parse(source.metadataJson ?? {});
    if (options.usePageTitle) title = page.title;
  }

  if (!text) throw new Error("Could not extract readable text from this source");
  const chunks = chunkSource(text, pages);
  if (!chunks.length) throw new Error("No chunks to index");
  await saveSourceChunks(source, text, chunks, pages?.length, title);
  return chunks.length;
}

// One call processes one batch. Failed requests throw so Inngest can retry this step.
export async function embedAndIndexSource(sourceId: string, offset: number, total: number) {
  const limit = Math.min(AI_POLICY.embedding.batchSize, total - offset);
  const source = await getChunkBatch(sourceId, offset, limit);
  if (!source) return false;
  if (source.chunks.length !== limit) throw new Error("Missing source chunks");

  const batch = source.chunks.map((chunk) => ({
    text: chunk.text,
    chunkIndex: chunk.chunkIndex,
    vectorId: chunk.qdrantPointId,
  }));
  await getPineconeIndex();
  const vectors = await embedTexts(batch.map((chunk) => chunk.text));
  await upsertSourceChunks(source, batch, vectors);

  // Reserve 100% for the final ready step.
  const progress = Math.min(99, Math.floor(((offset + limit) / total) * 100));
  const { count } = await sourceRepository.recordBatchProgress(sourceId, progress);
  if (count) return true;

  // The source may have been deleted while OpenAI or Pinecone was running.
  if (!(await sourceRepository.isSourceReady(sourceId))) {
    await removeVectors(source.workspaceId, [sourceId]);
  }
  return false;
}

export async function handleIndexingFailure(sourceId: string) {
  const source = await sourceRepository.failIndexing(sourceId, "Source processing failed after retries");
  if (source) await removeVectors(source.workspaceId, [sourceId]);
}

// Cleanup failures should not hide the original indexing or deletion result.
export async function removeVectors(workspaceId: string, sourceIds: string[]) {
  try {
    await deleteSourceVectors(workspaceId, sourceIds);
  } catch {
    console.error("Could not remove Pinecone vectors for sources", sourceIds);
  }
}
