import { extractText } from "unpdf";

type PdfChunk = {
  text: string;
  pageNumber: number;
  chunkIndex: number;
};

// Keep chunks on their original page so a future answer can cite that page.
export function chunkPdfPages(pages: string[]) {
  const chunks: PdfChunk[] = [];
  const chunkSize = 200;
  const overlap = 30;

  for (const [index, page] of pages.entries()) {
    if (!page.trim()) continue;
    const words = page.trim().split(/\s+/);

    // Repeat the last 30 words to preserve context between chunks.
    for (let start = 0; start < words.length; start += chunkSize - overlap) {
      const end = start + chunkSize;
      chunks.push({
        text: words.slice(start, end).join(" "),
        pageNumber: index + 1,
        chunkIndex: chunks.length,
      });
      if (end >= words.length) break;
    }
  }
  return chunks;
}

// Copy the buffer so the original file is still available for Cloudinary.
export async function extractPdf(buffer: Buffer) {
  const { totalPages, text: pages } = await extractText(new Uint8Array(buffer), {
    mergePages: false,
  });
  const text = pages.join("\n\n").trim();
  if (!text) throw new Error("No readable text found in the PDF. Scanned pages may need OCR.");

  return { text, pageCount: totalPages, chunks: chunkPdfPages(pages) };
}
