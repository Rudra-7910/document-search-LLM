import { AI_POLICY } from "./ai-policy.js";

export type TextChunk = {
  index: number;
  content: string;
  metadata?: Record<string, unknown>;
};

type ChunkOptions = {
  chunkSize?: number;
  chunkOverlap?: number;
  metadata?: Record<string, unknown>;
};

// Reuse whole words for context, unless we are splitting one long unbroken string.
function findChunkStart(chars: string[], cursor: number, overlap: number) {
  let start = Math.max(0, cursor - overlap);
  if (start === 0 || !/\s/.test(chars[cursor - 1])) return start;

  while (start < cursor && !/\s/.test(chars[start - 1])) start++;
  while (start < cursor && /\s/.test(chars[start])) start++;
  return start;
}

// Look backwards for a paragraph break, then a line break, then a word boundary.
function findChunkEnd(chars: string[], cursor: number, limit: number) {
  if (limit >= chars.length) return chars.length;

  let lineBreak = 0;
  let wordBreak = 0;
  for (let i = limit; i > cursor; i--) {
    if (chars[i] === "\n" && chars[i + 1] === "\n") return i;
    if (chars[i] === "\n" && !lineBreak) lineBreak = i;
    if (!wordBreak && /\s/.test(chars[i])) wordBreak = i;
  }

  // A single long word may have no separator within the limit.
  return lineBreak || wordBreak || limit;
}

/**
 * Split text, Markdown, scraped pages or transcripts into numbered chunks.
 * @param text - Full document text.
 * @param options.chunkSize - Maximum characters per chunk. Defaults to the AI policy.
 * @param options.chunkOverlap - Maximum characters to repeat. Overrides the policy percentage.
 * @param options.metadata - Shared details, such as the source ID.
 * @returns Non-empty chunks with zero-based indexes.
 */
export function chunkText(text: string, options: ChunkOptions = {}): TextChunk[] {
  const chunkSize = options.chunkSize ?? AI_POLICY.chunking.chunkSize;
  const defaultOverlap = Math.floor((chunkSize * AI_POLICY.chunking.overlapPercent) / 100);
  const chunkOverlap = options.chunkOverlap ?? defaultOverlap;

  if (!Number.isSafeInteger(chunkSize) || chunkSize < 1) {
    throw new RangeError("chunkSize must be a positive integer");
  }
  if (!Number.isSafeInteger(chunkOverlap) || chunkOverlap < 0 || chunkOverlap >= chunkSize) {
    throw new RangeError("chunkOverlap must be an integer from 0 to chunkSize - 1");
  }

  // Normalize Windows line endings and keep Unicode characters like emoji intact.
  const chars = Array.from(text.replace(/\r\n?/g, "\n").trim());
  const chunks: TextChunk[] = [];
  let cursor = 0;

  while (cursor < chars.length) {
    // The cursor points to new text. Only the start moves back for overlap.
    let start = findChunkStart(chars, cursor, chunkOverlap);
    let end = findChunkEnd(chars, cursor, start + chunkSize);

    // Drop overlap if it would force us to cut the first new word in half.
    const cutsWord = end < chars.length && !/\s/.test(chars[end]);
    if (cutsWord && start < cursor && /\s/.test(chars[cursor - 1])) {
      start = cursor;
      end = findChunkEnd(chars, cursor, start + chunkSize);
    }

    const content = chars.slice(start, end).join("").trim();
    chunks.push({ index: chunks.length, content, metadata: options.metadata });

    cursor = end;
    while (cursor < chars.length && /\s/.test(chars[cursor])) cursor++;
  }
  return chunks;
}

/**
 * Split each PDF page separately so chunks never cross a page boundary.
 * Page numbers start at 1 and chunk indexes continue across the whole PDF.
 */
export function chunkPdfPages(pages: string[], options: Omit<ChunkOptions, "metadata"> = {}) {
  const chunks: { text: string; pageNumber: number; chunkIndex: number }[] = [];
  for (const [index, page] of pages.entries()) {
    for (const chunk of chunkText(page, options)) {
      chunks.push({ text: chunk.content, pageNumber: index + 1, chunkIndex: chunks.length });
    }
  }
  return chunks;
}
