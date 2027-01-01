import "dotenv/config";
import { Firecrawl } from "firecrawl";
import { AppError } from "../types/app-errors.js";
import { linkSchema } from "../validators/source.validator.js";

// Use Firecrawl for public webpages and PDF links. Uploaded PDFs stay in pdf.ts.
export async function scrapeUrl(url: string) {
  const apiKey = process.env.FIRECRAWL_API_KEY;
  if (!apiKey) throw new AppError(503, "Website imports are not configured");

  const link = linkSchema.parse(url);
  const firecrawl = new Firecrawl({ apiKey });
  const document = await firecrawl.scrape(link, {
    formats: ["markdown"],
    onlyMainContent: true,
    parsers: [{ type: "pdf", mode: "auto", pages: true }],
  });

  const text = document.markdown?.trim();
  if (!text) throw new Error("Firecrawl returned no readable text");

  return { text, metadata: document.metadata, pages: document.pages };
}
