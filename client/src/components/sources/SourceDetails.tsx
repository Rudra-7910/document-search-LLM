import { ExternalLink } from "lucide-react";
import { Dialog } from "@/components/Dialog";
import { useSource } from "@/hooks/useSources";
import type { Source } from "@/types/source";

type Props = { source: Source; onClose: () => void };

export function SourceDetails({ source, onClose }: Props) {
  const { data, isPending, error } = useSource(source.workspaceId, source.id);

  return (
    <Dialog title={source.title} onClose={onClose}>
      {isPending && <p role="status">Loading source…</p>}
      {error && (
        <p role="alert" className="feedback">
          {error.message}
        </p>
      )}
      {data && (
        <div className="grid gap-4">
          <p className="text-sm text-muted-foreground">
            {data.type === "MarkDown" ? "Markdown" : data.type} · {data.status} ·{" "}
            {new Date(data.createdAt).toLocaleDateString()}
          </p>
          {data.url && /^https?:\/\//i.test(data.url) && (
            <a
              href={data.url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-start gap-2 text-violet-700 underline"
            >
              <ExternalLink size={18} className="mt-1 shrink-0" />
              <span className="wrap-anywhere">{data.url}</span>
            </a>
          )}
          {data.content && (
            <p className="leading-relaxed whitespace-pre-wrap wrap-anywhere">{data.content}</p>
          )}
        </div>
      )}
    </Dialog>
  );
}
