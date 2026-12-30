"use client";

import Link from "next/link";
import { useState } from "react";
import { ChevronLeft, FileText, Files, Link2, Plus, Trash2 } from "lucide-react";
import { useWorkspaces } from "@/hooks/useWorkspaces";
import { useBulkDeleteSources, useDeleteSource, useSources } from "@/hooks/useSources";
import { ConfirmDelete } from "@/components/ConfirmDelete";
import { ErrorAlert } from "@/components/ErrorAlert";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import type { Source } from "@/types/source";
import type { Workspace } from "@/types/workspace";
import { SourceDetails } from "./SourceDetails";
import { SourceForm } from "./SourceForm";

// Reuse the workspace list to get the name, role and notebook choices for this URL.
export function WorkspaceSources({ workspaceId }: { workspaceId: string }) {
  const { data, isPending, error, refetch } = useWorkspaces();
  const workspace = data?.find((item) => item.id === workspaceId);

  return (
    <main className="page-width py-8 sm:py-12">
      <Link
        href="/workspaces"
        className="mb-5 inline-flex items-center gap-1 text-sm text-muted-foreground hover:underline"
      >
        <ChevronLeft size={16} /> Workspaces
      </Link>
      {isPending && <Skeleton className="h-36" role="status" aria-label="Loading workspace" />}
      {error && <ErrorAlert message="Couldn’t load workspace." onRetry={refetch} />}
      {data && !workspace && (
        <Alert>
          <AlertDescription>This workspace is unavailable or you don’t have access.</AlertDescription>
        </Alert>
      )}
      {workspace && <SourceList workspace={workspace} />}
    </main>
  );
}

function SourceList({ workspace }: { workspace: Workspace }) {
  const { data: sources, isPending, error, refetch } = useSources(workspace.id);
  const remove = useDeleteSource(workspace.id);
  const bulkRemove = useBulkDeleteSources(workspace.id);
  const [adding, setAdding] = useState(false);
  const [viewing, setViewing] = useState<Source | null>(null);
  const [selected, setSelected] = useState<string[]>([]);
  const [deleting, setDeleting] = useState<Source | "bulk" | null>(null);
  const isOwner = workspace.role === "OWNER";
  const canAdd = isOwner && workspace.notebooks.length > 0;
  const deletion = deleting === "bulk" ? bulkRemove : remove;

  function toggleSelection(id: string) {
    if (selected.includes(id)) setSelected(selected.filter((item) => item !== id));
    else setSelected([...selected, id]);
  }

  function confirmDelete() {
    function done() {
      setDeleting(null);
      setSelected([]);
    }
    if (deleting === "bulk") bulkRemove.mutate(selected, { onSuccess: done });
    else if (deleting) remove.mutate(deleting.id, { onSuccess: done });
  }

  return (
    <>
      <div className="mb-9 flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-4xl font-bold tracking-tight wrap-anywhere sm:text-5xl">{workspace.name}</h1>
        {canAdd && (
          <Button size="lg" onClick={() => setAdding(true)}>
            <Plus /> Add source
          </Button>
        )}
      </div>
      <div className="mb-4 flex min-h-11 flex-wrap items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-xl font-semibold">
          Sources {sources && <Badge variant="secondary">{sources.length}</Badge>}
        </h2>
        {isOwner && selected.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            {selected.length === 100 && <span className="text-sm">100 sources per batch</span>}
            <Button variant="outline" onClick={() => setSelected([])}>
              Clear
            </Button>
            <Button
              variant="destructive"
              onClick={() => {
                bulkRemove.reset();
                setDeleting("bulk");
              }}
            >
              <Trash2 /> Delete selected ({selected.length})
            </Button>
          </div>
        )}
      </div>
      {isOwner && !canAdd && (
        <Alert className="mb-4">
          <AlertDescription>
            This workspace needs an active notebook before you can add sources.
          </AlertDescription>
        </Alert>
      )}
      {isPending && (
        <div className="grid gap-3" role="status" aria-label="Loading sources">
          <Skeleton className="h-20" />
          <Skeleton className="h-20" />
        </div>
      )}
      {error && <ErrorAlert message={error.message} onRetry={refetch} />}
      {sources?.length === 0 && (
        <Empty className="border bg-card px-5 py-16">
          <EmptyHeader>
            <EmptyMedia>
              <Files size={55} strokeWidth={1.4} fill="#d6ceff" />
            </EmptyMedia>
            <EmptyTitle className="text-xl font-bold">No sources yet</EmptyTitle>
            {canAdd && (
              <EmptyDescription>
                Add text, Markdown, a web link or a PDF link to get started.
              </EmptyDescription>
            )}
          </EmptyHeader>
        </Empty>
      )}

      <ul className="divide-y rounded-2xl bg-card has-[li]:border">
        {sources?.map((source) => (
          <li key={source.id} className="flex items-center gap-2 px-3 py-2 sm:gap-4 sm:px-5">
            {isOwner && (
              <Checkbox
                aria-label={`Select ${source.title}`}
                checked={selected.includes(source.id)}
                disabled={selected.length >= 100 && !selected.includes(source.id)}
                onCheckedChange={() => toggleSelection(source.id)}
              />
            )}
            <Button
              variant="ghost"
              className="h-auto min-w-0 flex-1 justify-start gap-3 rounded-xl px-2 py-3 text-left"
              onClick={() => setViewing(source)}
            >
              <span className="hidden rounded-xl bg-violet-100 p-3 sm:block">
                {source.type === "URL" ? <Link2 className="size-5" /> : <FileText className="size-5" />}
              </span>
              <span className="min-w-0">
                <span className="block truncate text-base font-semibold">{source.title}</span>
                <span className="block truncate text-sm font-normal text-muted-foreground">
                  {source.type === "MarkDown" ? "Markdown" : source.type} ·{" "}
                  {workspace.notebooks.find((item) => item.id === source.notebookId)?.title ??
                    "Notebook"}
                </span>
              </span>
            </Button>
            <Badge variant={source.status === "Failed" ? "destructive" : "secondary"}>
              {source.status}
            </Badge>
            {isOwner && (
              <Button
                variant="ghost"
                size="icon"
                className="text-muted-foreground hover:bg-red-50 hover:text-red-700"
                aria-label={`Delete ${source.title}`}
                onClick={() => {
                  remove.reset();
                  setDeleting(source);
                }}
              >
                <Trash2 />
              </Button>
            )}
          </li>
        ))}
      </ul>

      {adding && canAdd && <SourceForm workspace={workspace} onClose={() => setAdding(false)} />}
      {viewing && <SourceDetails source={viewing} onClose={() => setViewing(null)} />}
      {deleting && isOwner && (
        <ConfirmDelete
          title={deleting === "bulk" ? "Delete selected sources?" : "Delete source?"}
          message={
            deleting === "bulk"
              ? `Remove the selected sources (${selected.length}) from this workspace?`
              : `Remove “${deleting.title}” from this workspace?`
          }
          onClose={() => setDeleting(null)}
          onConfirm={confirmDelete}
          pending={deletion.isPending}
          error={deletion.error}
        />
      )}
    </>
  );
}
