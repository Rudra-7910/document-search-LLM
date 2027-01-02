"use client";

import Link from "next/link";
import Image from "next/image";
import { useState } from "react";
import { ArrowLeft, MessagesSquare, Plus, Trash2 } from "lucide-react";
import { useWorkspaces } from "@/hooks/useWorkspaces";
import { useBulkDeleteSources, useDeleteSource, useSources } from "@/hooks/useSources";
import { ConfirmDelete } from "@/components/ConfirmDelete";
import { ErrorAlert } from "@/components/ErrorAlert";
import { SearchField } from "@/components/SearchField";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Empty, EmptyDescription, EmptyTitle } from "@/components/ui/empty";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Skeleton } from "@/components/ui/skeleton";
import type { Source } from "@/types/source";
import type { Workspace } from "@/types/workspace";
import { SourceDetails } from "./SourceDetails";
import { SourceForm } from "./SourceForm";
import { sourceTypes } from "./SourceInfo";
import { SourceRow } from "./SourceRow";

export function WorkspaceSources({ workspaceId }: { workspaceId: string }) {
  const { data, isPending, error, refetch } = useWorkspaces();
  const workspace = data?.find((item) => item.id === workspaceId);

  return (
    <main className="page-width py-8 sm:py-12">
      <Link href="/workspaces" className="mb-5 inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground">
        <ArrowLeft size={16} /> All workspaces
      </Link>
      {isPending && <Skeleton className="h-36" role="status" aria-label="Loading workspace" />}
      {error && <ErrorAlert message="Couldn’t load workspace." onRetry={refetch} />}
      {data && !workspace && (
        <Alert><AlertDescription>This workspace is unavailable or you don’t have access.</AlertDescription></Alert>
      )}
      {workspace && <SourceList workspace={workspace} />}
    </main>
  );
}

function SourceList({ workspace }: { workspace: Workspace }) {
  const { data: sources = [], isPending, error, refetch } = useSources(workspace.id);
  const remove = useDeleteSource(workspace.id);
  const bulkRemove = useBulkDeleteSources(workspace.id);
  const [adding, setAdding] = useState(false);
  const [viewing, setViewing] = useState<Source | null>(null);
  const [deleting, setDeleting] = useState<Source | "bulk" | null>(null);
  const [selected, setSelected] = useState<string[]>([]);
  const [search, setSearch] = useState("");
  const [notebook, setNotebook] = useState("");
  const [type, setType] = useState("");
  const [status, setStatus] = useState("");

  const isOwner = workspace.role === "OWNER";
  const canAdd = isOwner && workspace.notebooks.length > 0;
  const deletion = deleting === "bulk" ? bulkRemove : remove;

  // Search and filter the cached list. Typing doesn't make API calls.
  const query = search.trim().toLowerCase();
  const visible = sources.filter((source) => {
    if (notebook && source.notebookId !== notebook) return false;
    if (type && source.type !== type) return false;
    if (status && source.status !== status) return false;
    return source.title.toLowerCase().includes(query) || source.url?.toLowerCase().includes(query);
  });

  // Only visible sources can be deleted together. The API accepts at most 100.
  const selectedIds = visible.filter((item) => selected.includes(item.id)).map((item) => item.id);
  const allSelected = selectedIds.length === Math.min(100, visible.length);

  function toggleSelection(id: string) {
    if (selectedIds.includes(id)) setSelected(selectedIds.filter((item) => item !== id));
    else setSelected([...selectedIds, id]);
  }

  function resetFilters() {
    setSearch("");
    setNotebook("");
    setType("");
    setStatus("");
    setSelected([]);
  }

  function confirmDelete() {
    function done() {
      setDeleting(null);
      setSelected([]);
    }
    if (deleting === "bulk") bulkRemove.mutate(selectedIds, { onSuccess: done });
    else if (deleting) remove.mutate(deleting.id, { onSuccess: done });
  }

  return (
    <>
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0">
          <h1 className="page-title wrap-anywhere">{workspace.name}</h1>
          <p className="mt-2 text-muted-foreground">
            {workspace.notebooks.length} {workspace.notebooks.length === 1 ? "notebook" : "notebooks"}
            {!isOwner && " · Read-only access"}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {workspace.notebooks.length > 0 && (
            <Link href={`/workspaces/${workspace.id}/chat`}
              className="inline-flex h-11 items-center gap-2 rounded-xl border border-violet-200 bg-violet-100 px-4 text-sm font-semibold text-violet-950 hover:bg-violet-200">
              <MessagesSquare className="size-4" /> Chat
            </Link>
          )}
          {canAdd && (
            <Button size="lg" onClick={() => setAdding(true)}><Plus /> Add source</Button>
          )}
        </div>
      </div>

      {isOwner && !canAdd && (
        <Alert className="mb-4"><AlertDescription>This workspace needs an active notebook before you can add sources.</AlertDescription></Alert>
      )}
      {isPending && <Skeleton className="h-56" role="status" aria-label="Loading sources" />}
      {error && <ErrorAlert message="Couldn’t load sources." onRetry={refetch} />}
      {!isPending && !error && !sources.length && (
        <Empty className="paper min-h-80 border border-violet-200 p-6">
          <Image src="/notebook.svg" width={170} height={170} alt="" />
          <EmptyTitle className="text-2xl font-bold">No sources yet</EmptyTitle>
          <EmptyDescription className="max-w-sm text-base text-foreground/75">
            {canAdd ? "Upload a PDF or add a website, a YouTube video or your own notes." : "Sources will appear here when the workspace owner adds them."}
          </EmptyDescription>
        </Empty>
      )}

      {sources.length > 0 && (
        <section aria-label="Source library">
          <div className="mb-4 grid grid-cols-2 gap-2 md:flex md:items-center md:gap-3">
            <div className="col-span-2 min-w-0 md:flex-1">
              <SearchField label="Search titles and links" value={search} onChange={setSearch} />
            </div>
            {workspace.notebooks.length > 1 && (
              <NativeSelect aria-label="Filter by notebook" className="col-span-2 md:w-48" value={notebook} onChange={(e) => setNotebook(e.target.value)}>
                <NativeSelectOption value="">All notebooks</NativeSelectOption>
                {workspace.notebooks.map((book) => <NativeSelectOption key={book.id} value={book.id}>{book.title}</NativeSelectOption>)}
              </NativeSelect>
            )}
            <NativeSelect aria-label="Filter by type" className="md:w-40" value={type} onChange={(e) => setType(e.target.value)}>
              <NativeSelectOption value="">All types</NativeSelectOption>
              {sourceTypes.map((item) => <NativeSelectOption key={item.type} value={item.type}>{item.label}</NativeSelectOption>)}
            </NativeSelect>
            <NativeSelect aria-label="Filter by status" className="md:w-40" value={status} onChange={(e) => setStatus(e.target.value)}>
              <NativeSelectOption value="">All statuses</NativeSelectOption>
              {["Ready", "Processing", "Failed", "Pending"].map((state) => <NativeSelectOption key={state}>{state}</NativeSelectOption>)}
            </NativeSelect>
          </div>

          {!visible.length ? (
            <Empty className="border bg-white">
              <EmptyTitle>No matching sources</EmptyTitle>
              <Button variant="outline" onClick={resetFilters}>Clear filters</Button>
            </Empty>
          ) : (
            <div className="overflow-hidden rounded-2xl border bg-white">
              <div className="flex min-h-14 flex-wrap items-center gap-2 border-b bg-stone-50/80 px-3 py-2 sm:gap-4 sm:px-5">
                {isOwner && (
                  <Checkbox
                    className="border-stone-300 bg-white"
                    aria-label="Select visible sources (up to 100)"
                    checked={allSelected}
                    indeterminate={!allSelected && selectedIds.length > 0}
                    onCheckedChange={() => setSelected(allSelected ? [] : visible.slice(0, 100).map((item) => item.id))}
                  />
                )}
                <h2 className="text-sm font-semibold">
                  {selectedIds.length ? `${selectedIds.length} selected` : `Sources (${visible.length})`}
                </h2>
                {isOwner && selectedIds.length > 0 && (
                  <div className="ml-auto flex items-center gap-2">
                    <Button variant="ghost" size="sm" onClick={() => setSelected([])}>Clear</Button>
                    <Button variant="destructive" size="sm" onClick={() => { bulkRemove.reset(); setDeleting("bulk"); }}>
                      <Trash2 /> Delete selected
                    </Button>
                  </div>
                )}
              </div>
              <ul className="divide-y">
                {visible.map((source) => (
                  <SourceRow
                    key={source.id}
                    source={source}
                    notebook={workspace.notebooks.find((item) => item.id === source.notebookId)?.title ?? "Notebook"}
                    isOwner={isOwner}
                    selected={selectedIds.includes(source.id)}
                    atLimit={selectedIds.length >= 100}
                    onSelect={() => toggleSelection(source.id)}
                    onOpen={() => setViewing(source)}
                    onDelete={() => { remove.reset(); setDeleting(source); }}
                  />
                ))}
              </ul>
            </div>
          )}
        </section>
      )}

      {adding && canAdd && (
        <SourceForm workspace={workspace} notebookId={notebook} onClose={() => setAdding(false)} />
      )}
      {viewing && <SourceDetails source={viewing} onClose={() => setViewing(null)} />}
      {deleting && isOwner && (
        <ConfirmDelete
          title={deleting === "bulk" ? "Delete selected sources?" : "Delete source?"}
          message={deleting === "bulk"
            ? `Remove the selected sources (${selectedIds.length}) from this workspace?`
            : `Remove “${deleting.title}” from this workspace?`}
          onClose={() => setDeleting(null)}
          onConfirm={confirmDelete}
          pending={deletion.isPending}
          error={deletion.error}
        />
      )}
    </>
  );
}
