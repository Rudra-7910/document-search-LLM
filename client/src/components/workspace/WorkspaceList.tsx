"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { BookOpen, Pencil, Plus, Trash2 } from "lucide-react";
import { useWorkspaces, useDeleteWorkspace } from "@/hooks/useWorkspaces";
import type { Workspace } from "@/types/workspace";
import { ConfirmDelete } from "@/components/ConfirmDelete";
import { ErrorAlert } from "@/components/ErrorAlert";
import { SearchField } from "@/components/SearchField";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import { Empty, EmptyDescription, EmptyTitle } from "@/components/ui/empty";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Skeleton } from "@/components/ui/skeleton";
import { WorkspaceCover } from "./WorkspaceCover";
import { WorkspaceForm } from "./WorkspaceForm";

export function WorkspaceList() {
  const { data, isPending, isError, refetch } = useWorkspaces();
  const remove = useDeleteWorkspace();
  const [editing, setEditing] = useState<Workspace | "new" | null>(null);
  const [deleting, setDeleting] = useState<Workspace | null>(null);
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("updated");
  const [role, setRole] = useState("All");

  // Filter first so sorting never changes the original TanStack Query data.
  const query = search.trim().toLowerCase();
  const visible = data?.filter((item) => {
    if (role === "Owned" && item.role !== "OWNER") return false;
    if (role === "Shared" && item.role === "OWNER") return false;
    return item.name.toLowerCase().includes(query) || item.slug.toLowerCase().includes(query);
  }) ?? [];

  if (sort === "name") visible.sort((a, b) => a.name.localeCompare(b.name));
  else visible.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));

  function resetFilters() {
    setRole("All");
    setSearch("");
  }

  return (
    <main className="page-width py-9 sm:py-14">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <h1 className="page-title">Workspaces</h1>
        {data && data.length > 0 && (
          <Button size="lg" onClick={() => setEditing("new")}>
            <Plus /> New workspace
          </Button>
        )}
      </div>

      {isPending && (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3" role="status" aria-label="Loading workspaces">
          <Skeleton className="h-64" />
          <Skeleton className="h-64" />
          <Skeleton className="hidden h-64 lg:block" />
        </div>
      )}
      {isError && <ErrorAlert message="Couldn’t load workspaces." onRetry={refetch} />}

      {data?.length === 0 && (
        <Empty className="paper min-h-[50dvh] gap-3 border border-violet-200 px-6 py-10">
          <Image src="/notebook.svg" width={215} height={215} alt="" />
          <EmptyTitle className="text-3xl font-bold tracking-tight">Your first workspace</EmptyTitle>
          <EmptyDescription className="max-w-sm text-base text-foreground/75">
            Pick a topic and keep its PDFs, videos, links and notes together.
          </EmptyDescription>
          <Button className="mt-3" size="lg" onClick={() => setEditing("new")}>
            <Plus /> Create a workspace
          </Button>
        </Empty>
      )}

      {data && data.length > 0 && (
        <>
          <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-1" role="group" aria-label="Workspace access">
              {["All", "Owned", "Shared"].map((filter) => (
                <Button key={filter} variant="ghost" aria-pressed={role === filter}
                  className="rounded-full px-4 text-muted-foreground aria-pressed:bg-[#e9e4ff] aria-pressed:text-[#483883]"
                  onClick={() => setRole(filter)}>
                  {filter}
                </Button>
              ))}
            </div>
            <div className="grid w-full gap-2 min-[480px]:grid-cols-[1fr_auto] md:w-auto md:grid-cols-[245px_auto]">
              <SearchField label="Search workspaces" value={search} onChange={setSearch} />
              <NativeSelect value={sort} onChange={(event) => setSort(event.target.value)} aria-label="Sort workspaces">
                <NativeSelectOption value="updated">Last updated</NativeSelectOption>
                <NativeSelectOption value="name">Name A–Z</NativeSelectOption>
              </NativeSelect>
            </div>
          </div>
          {visible.length === 0 && (
            <Empty className="border bg-white">
              <EmptyTitle>No matching workspaces</EmptyTitle>
              <Button variant="outline" onClick={resetFilters}>Show all workspaces</Button>
            </Empty>
          )}
          <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {visible.map((workspace) => (
              <li key={workspace.id} className="min-w-0">
                <Card className="h-full gap-0 rounded-[20px] py-0 ring-border transition-shadow hover:shadow-md">
                  <Link className="group grow focus-visible:outline-offset-[-3px]" href={`/workspaces/${workspace.id}`}>
                    <WorkspaceCover index={data.indexOf(workspace)} />
                    <CardContent className="py-4">
                      <h2 className="truncate text-xl font-bold tracking-tight" title={workspace.name}>{workspace.name}</h2>
                      <p className="mt-1 flex items-center gap-1.5 text-muted-foreground">
                        <BookOpen className="size-4" />
                        {workspace.notebooks.length} {workspace.notebooks.length === 1 ? "notebook" : "notebooks"}
                        <span aria-hidden="true">·</span>
                        {new Date(workspace.updatedAt).toLocaleDateString("en", { month: "short", day: "numeric", year: "numeric" })}
                      </p>
                    </CardContent>
                  </Link>
                  <CardFooter className="min-h-14 justify-between border-t py-2 [.border-t]:pt-2">
                    <Badge variant="secondary" className="h-6 px-2.5">{workspace.role === "OWNER" ? "Owner" : "Member"}</Badge>
                    {workspace.role === "OWNER" && (
                      <div className="flex gap-1 text-muted-foreground">
                        <Button size="icon" variant="ghost" aria-label={`Edit ${workspace.name}`} onClick={() => setEditing(workspace)}>
                          <Pencil />
                        </Button>
                        <Button size="icon" variant="ghost" className="hover:bg-red-50 hover:text-red-700"
                          aria-label={`Delete ${workspace.name}`}
                          onClick={() => { remove.reset(); setDeleting(workspace); }}>
                          <Trash2 />
                        </Button>
                      </div>
                    )}
                  </CardFooter>
                </Card>
              </li>
            ))}
          </ul>
        </>
      )}

      {editing && (
        <WorkspaceForm
          workspace={editing === "new" ? undefined : editing}
          onClose={() => setEditing(null)}
          onSaved={() => { resetFilters(); setEditing(null); }}
        />
      )}
      {deleting && (
        <ConfirmDelete
          title="Delete workspace?"
          message={`“${deleting.name}” and all its notebooks and sources will be permanently deleted.`}
          pending={remove.isPending}
          error={remove.error}
          onClose={() => setDeleting(null)}
          onConfirm={() => remove.mutate(deleting.id, { onSuccess: () => setDeleting(null) })}
        />
      )}
    </main>
  );
}
