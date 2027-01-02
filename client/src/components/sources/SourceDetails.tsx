import { useState } from "react";
import { Check, Copy, ExternalLink } from "lucide-react";
import { ErrorAlert } from "@/components/ErrorAlert";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { useSource } from "@/hooks/useSources";
import type { Source } from "@/types/source";
import { SourceIcon, SourceStatus, sourceInfo } from "./SourceInfo";

type Props = { source: Source; onClose: () => void };

export function SourceDetails({ source, onClose }: Props) {
  const { data, isPending, error, refetch } = useSource(source.workspaceId, source.id);
  const [copyLabel, setCopyLabel] = useState("Copy text");

  async function copyText() {
    if (!data?.content) return;
    try {
      await navigator.clipboard.writeText(data.content);
      setCopyLabel("Copied");
    } catch {
      setCopyLabel("Select text to copy");
    }
  }

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="gap-5 sm:max-w-2xl">
        <DialogHeader className="min-w-0 pr-8">
          <div className="flex items-center gap-3">
            <SourceIcon type={source.type} />
            <DialogTitle className="min-w-0 text-left text-xl leading-tight font-bold wrap-anywhere">
              {data?.title ?? source.title}
            </DialogTitle>
          </div>
        </DialogHeader>
        {isPending && <Skeleton className="h-40" role="status" aria-label="Loading source" />}
        {error && <ErrorAlert message={error.message} onRetry={refetch} />}
        {data && (
          <div className="grid min-w-0 gap-4">
            <div className="flex flex-wrap items-center gap-3 text-muted-foreground">
              <SourceStatus source={data} />
              {sourceInfo(data.type).label} · {new Date(data.createdAt).toLocaleDateString()}
            </div>
            {data.url && /^https?:\/\//i.test(data.url) && (
              <a href={data.url} target="_blank" rel="noopener noreferrer"
                className="flex min-w-0 items-center gap-2 text-violet-800 hover:underline">
                <ExternalLink className="size-4 shrink-0" />
                <span className="truncate">{data.url}</span>
              </a>
            )}
            {data.status === "Failed" && (
              <ErrorAlert message={data.errorMessage || "Processing failed. Check the source and add it again."} />
            )}
            {data.status === "Processing" && (
              <div role="status" className="grid gap-2 text-muted-foreground">
                <progress className="h-2 w-full accent-violet-600" aria-label="Indexing progress"
                  value={data.indexingProgress || undefined} max={100} />
                You can close this window while your source is being indexed.
              </div>
            )}
            {data.content && (
              <section className="min-w-0 border-t pt-3">
                <div className="mb-2 flex items-center justify-between">
                  <h3 className="font-semibold">Source text</h3>
                  <Button size="sm" variant="ghost" onClick={copyText}>
                    {copyLabel === "Copied" ? <Check /> : <Copy />} {copyLabel}
                  </Button>
                </div>
                <p tabIndex={0} className="max-h-[45dvh] overflow-y-auto rounded-xl bg-muted/60 p-4 text-base leading-relaxed whitespace-pre-wrap wrap-anywhere">
                  {data.content}
                </p>
              </section>
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
