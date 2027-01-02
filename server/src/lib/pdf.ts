import { extractText } from "unpdf";
import { AppError } from "../types/app-errors.js";
import { contentSchema } from "../validators/source.validator.js";
import { chunkPdfPages } from "./chunking.js";

// Keep existing imports from pdf.ts working.
export { chunkPdfPages };

// Split by page so the stored chunks retain their original page numbers.
export async function extractPdf(buffer: Buffer) {
  const { totalPages, text: pages } = await extractText(new Uint8Array(buffer), {
    mergePages: false,
  }).catch(() => {
    throw new AppError(422, "Could not read this PDF. Check that it opens without a password.");
  });
  const text = pages.join("\n\n").trim();
  if (!text) throw new AppError(422, "No readable text found in the PDF. Scanned pages may need OCR.");
  const result = contentSchema.safeParse(text);
  if (!result.success) throw new AppError(422, result.error.issues[0].message);

  return { text, pageCount: totalPages, chunks: chunkPdfPages(pages) };
}
