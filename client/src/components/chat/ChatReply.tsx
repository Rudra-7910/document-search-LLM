import { useState } from "react";
import { BookOpen, Sparkles } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import type { ChatMessage, Citation } from "@/types/chat";

export function ChatReply({ message }: { message: ChatMessage }) {
  const [reading, setReading] = useState<Citation | null>(null);
  // Citation numbers follow the stored chunk IDs, independent of database row order.
  const citations = message.sources?.map((id) => message.citations.find((item) => item.chunkId === id)) ?? [];

  return (
    <article className="grid gap-3">
      <h3 className="flex items-center gap-2 text-sm font-bold">
        <Sparkles className="size-4 text-violet-700" /> Notebook LLM
      </h3>
      <div className="leading-7 whitespace-pre-wrap wrap-anywhere">
        {message.content.split(/(\[\d+\])/g).map((part, i) => {
          if (i % 2 === 0) return part;
          const number = Number(part.slice(1, -1));
          const citation = citations[number - 1];
          if (!citation) return part;
          return (
            <button key={i} className="mx-0.5 inline-grid min-w-5 place-items-center rounded-md bg-violet-100 px-1 align-top text-xs leading-5 font-bold text-violet-900 hover:bg-violet-200"
              aria-label={`Read citation ${number}`} onClick={() => setReading(citation)}>
              {number}
            </button>
          );
        })}
      </div>
      <div className="flex flex-wrap gap-2">
        {citations.map((item, i) => item && (
          <button key={item.chunkId} className="flex max-w-full items-center gap-2 rounded-xl border bg-white px-3 py-2 text-left text-sm hover:border-violet-400"
            onClick={() => setReading(item)}>
            <BookOpen className="size-4 shrink-0 text-violet-700" />
            <span className="truncate">{i + 1}. {item.title}</span>
            {item.page && <span className="shrink-0 text-muted-foreground">p. {item.page}</span>}
          </button>
        ))}
      </div>
      {reading && (
        <Dialog open onOpenChange={() => setReading(null)}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle className="pr-7 wrap-anywhere">{reading.title}</DialogTitle>
            </DialogHeader>
            <div className="text-sm text-muted-foreground">Source excerpt{reading.page && ` · Page ${reading.page}`}</div>
            <blockquote className="border-l-2 border-violet-400 pl-4 text-base leading-relaxed whitespace-pre-wrap wrap-anywhere">
              {reading.snippet}
            </blockquote>
          </DialogContent>
        </Dialog>
      )}
    </article>
  );
}
