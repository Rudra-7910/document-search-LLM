"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowLeft } from "lucide-react";
import { ErrorAlert } from "@/components/ErrorAlert";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Skeleton } from "@/components/ui/skeleton";
import { useWorkspaces } from "@/hooks/useWorkspaces";
import { useSources } from "@/hooks/useSources";
import { ChatPanel } from "./ChatPanel";

export function NotebookChat({ workspaceId }: { workspaceId: string }) {
  const [selected, setSelected] = useState("");
  const workspaces = useWorkspaces();
  const sources = useSources(workspaceId);
  const workspace = workspaces.data?.find((item) => item.id === workspaceId);
  const notebookId = selected || workspace?.notebooks[0]?.id;
  const notebookSources = sources.data?.filter((source) => source.notebookId === notebookId) ?? [];
  const ready = notebookSources.filter((source) => source.status === "Ready");
  const back = `/workspaces/${workspaceId}`;

  return (
    <main className="page-width flex h-[calc(100dvh-73px)] min-h-[470px] flex-col gap-4 py-4 sm:gap-5 sm:py-6">
      <div className="flex items-center justify-between gap-3">
        <Link className="inline-flex min-w-0 items-center gap-2 text-sm font-semibold hover:text-violet-800" href={back}>
          <ArrowLeft className="size-4 shrink-0" />
          <span className="truncate">{workspace?.name ?? "Workspace"}</span>
          <span className="hidden text-muted-foreground sm:inline">/ Sources</span>
        </Link>
        {notebookId && (
          <NativeSelect aria-label="Chat notebook" className="w-2/5 max-w-56" value={notebookId}
            onChange={(event) => setSelected(event.target.value)}>
            {workspace?.notebooks.map((item) => (
              <NativeSelectOption key={item.id} value={item.id}>{item.title}</NativeSelectOption>
            ))}
          </NativeSelect>
        )}
      </div>
      {workspaces.error || sources.error ? (
        <ErrorAlert message="Couldn’t load this notebook." onRetry={() => { workspaces.refetch(); sources.refetch(); }} />
      ) : workspaces.isPending || sources.isPending ? (
        <Skeleton className="flex-1 rounded-3xl" />
      ) : !notebookId ? (
        <ErrorAlert message="This notebook is unavailable." />
      ) : (
        <ChatPanel key={notebookId} workspaceId={workspaceId} notebookId={notebookId} sources={ready}
          processing={notebookSources.some((source) => source.status === "Processing")} />
      )}
    </main>
  );
}
