import { fetchTranscript } from "youtube-transcript";

// Keep the original caption timestamps for future video citations.
export async function getYoutubeTranscript(videoUrlOrId: string, language?: string) {
  const segments = await fetchTranscript(videoUrlOrId, { lang: language });
  const text = segments.map((segment) => segment.text).join(" ").trim();
  if (!text) throw new Error("No captions found for this video");

  return { text, segments };
}
