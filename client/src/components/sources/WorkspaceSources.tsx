"use client";

import Link from "next/link";
import { useState } from "react";
import { ChevronLeft, FileText, Files, Link2, Plus, Trash2 } from "lucide-react";
import { useWorkspaces } from "@/hooks/useWorkspaces";
import { useBulkDeleteSources, useDeleteSource, useSources } from "@/hooks/useSources";
import { ConfirmDelete } from "@/components/Dialog";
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
      {isPending && <p role="status">Loading workspace…</p>}
      {error && (
        <p className="feedback" role="alert">
          Couldn’t load workspace.{" "}
          <button className="underline" onClick={() => refetch()}>
            Retry
          </button>
        </p>
      )}
      {data && !workspace && <p>This workspace is unavailable or you don’t have access.</p>}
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
          <button className="action" onClick={() => setAdding(true)}>
            <Plus size={18} /> Add source
          </button>
        )}
      </div>
      <div className="mb-4 flex min-h-11 flex-wrap items-center justify-between gap-2">
        <h2 className="text-xl font-semibold">
          Sources {sources && <span className="text-muted-foreground">({sources.length})</span>}
        </h2>
        {isOwner && selected.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            {selected.length === 100 && <span className="text-sm">100 sources per batch</span>}
            <button className="secondary" onClick={() => setSelected([])}>
              Clear
            </button>
            <button
              className="danger"
              onClick={() => {
                bulkRemove.reset();
                setDeleting("bulk");
              }}
            >
              <Trash2 size={16} /> Delete selected ({selected.length})
            </button>
          </div>
        )}
      </div>
      {isOwner && !canAdd && (
        <p className="mb-4 text-muted-foreground">
          This workspace needs an active notebook before you can add sources.
        </p>
      )}
      {isPending && <p role="status">Loading sources…</p>}
      {error && (
        <p className="feedback" role="alert">
          {error.message}{" "}
          <button className="underline" onClick={() => refetch()}>
            Retry
          </button>
        </p>
      )}
      {sources?.length === 0 && (
        <div className="grid justify-items-center gap-3 rounded-2xl border border-dashed border-zinc-300 bg-white px-5 py-16 text-center">
          <Files size={55} strokeWidth={1.4} fill="#d6ceff" />
          <h3 className="text-xl font-bold">No sources yet</h3>
          {canAdd && (
            <p className="text-muted-foreground">
              Add text, Markdown, a web link or a PDF link to get started.
            </p>
          )}
        </div>
      )}
      <ul className="divide-y rounded-2xl bg-white has-[li]:border">
        {sources?.map((source) => (
          <li key={source.id} className="flex items-center gap-3 px-3 py-2 sm:px-5">
            {isOwner && (
              <input
                type="checkbox"
                className="size-4 shrink-0 accent-violet-700"
                aria-label={`Select ${source.title}`}
                checked={selected.includes(source.id)}
                disabled={selected.length >= 100 && !selected.includes(source.id)}
                onChange={() => toggleSelection(source.id)}
              />
            )}
            <button
              className="flex min-w-0 grow items-center gap-3 py-3 text-left hover:underline"
              onClick={() => setViewing(source)}
            >
              <span className="hidden rounded-xl bg-violet-100 p-3 sm:block">
                {source.type === "URL" ? <Link2 size={19} /> : <FileText size={19} />}
              </span>
              <span className="min-w-0">
                <span className="block truncate font-semibold">{source.title}</span>
                <span className="block truncate text-sm text-muted-foreground">
                  {source.type === "MarkDown" ? "Markdown" : source.type} ·{" "}
                  {workspace.notebooks.find((item) => item.id === source.notebookId)?.title ??
                    "Notebook"}
                </span>
              </span>
            </button>
            <span className="rounded-full bg-zinc-100 px-2.5 py-1 text-xs font-medium text-muted-foreground">
              {source.status}
            </span>
            {isOwner && (
              <button
                className="icon-button"
                aria-label={`Delete ${source.title}`}
                onClick={() => {
                  remove.reset();
                  setDeleting(source);
                }}
              >
                <Trash2 size={17} />
              </button>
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
