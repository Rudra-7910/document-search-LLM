"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowUpRight, Folder, Pencil, Plus, Trash2 } from "lucide-react";
import { useWorkspaces, useDeleteWorkspace } from "@/hooks/useWorkspaces";
import type { Workspace } from "@/types/workspace";
import { ConfirmDelete } from "@/components/ConfirmDelete";
import { ErrorAlert } from "@/components/ErrorAlert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter } from "@/components/ui/card";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import { WorkspaceForm } from "./WorkspaceForm";

const colors = ["#d6ceff", "#ffe69b", "#bfebd0", "#ffcdbb"];

export function WorkspaceList() {
  const { data, isPending, isError, refetch } = useWorkspaces();
  const remove = useDeleteWorkspace();
  const [editing, setEditing] = useState<Workspace | "new" | null>(null);
  const [deleting, setDeleting] = useState<Workspace | null>(null);

  return (
    <main className="page-width py-10 sm:py-16">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">Workspaces</h1>
        {data && data.length > 0 && (
          <Button size="lg" onClick={() => setEditing("new")}>
            <Plus /> New workspace
          </Button>
        )}
      </div>

      {isPending && (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3" role="status" aria-label="Loading workspaces">
          <Skeleton className="h-60" />
          <Skeleton className="h-60" />
          <Skeleton className="hidden h-60 lg:block" />
        </div>
      )}
      {isError && <ErrorAlert message="Couldn’t load workspaces." onRetry={refetch} />}

      {data?.length === 0 && (
        <Empty className="paper px-6 py-10">
          <EmptyHeader>
            <EmptyMedia>
              <Image src="/notebook.svg" width={210} height={210} alt="" />
            </EmptyMedia>
            <EmptyTitle className="text-2xl font-bold">Your first workspace</EmptyTitle>
            <EmptyDescription className="text-base text-foreground/80">
              Keep notes, links and PDFs together for one topic.
            </EmptyDescription>
          </EmptyHeader>
          <Button size="lg" onClick={() => setEditing("new")}>
            <Plus /> Create a workspace
          </Button>
        </Empty>
      )}

      <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {data?.map((workspace, index) => (
          <li key={workspace.id} className="min-w-0">
            <Card className="h-full gap-0 py-0 ring-border transition-shadow hover:shadow-md">
              <Link
                className="group grow focus-visible:outline-offset-[-3px]"
                href={`/workspaces/${workspace.id}`}
              >
                <div
                  className="paper flex items-start justify-between p-5"
                  style={{ backgroundColor: colors[index % colors.length] }}
                >
                  <Folder className="size-12 -rotate-6" strokeWidth={1.4} fill="#fffef5" />
                  <ArrowUpRight className="size-5 transition group-hover:translate-x-1 group-hover:-translate-y-1" />
                </div>
                <CardContent className="py-4">
                  <h2 className="text-xl font-bold tracking-tight wrap-anywhere">{workspace.name}</h2>
                  <CardDescription>
                    {workspace.notebooks.length}{" "}
                    {workspace.notebooks.length === 1 ? "notebook" : "notebooks"}
                  </CardDescription>
                </CardContent>
              </Link>
              <CardFooter className="min-h-14 justify-between border-t py-2">
                <Badge variant="secondary">{workspace.role === "OWNER" ? "Owner" : "Member"}</Badge>
                {workspace.role === "OWNER" && (
                  <div className="flex gap-1">
                    <Button
                      size="icon"
                      variant="ghost"
                      aria-label={`Edit ${workspace.name}`}
                      onClick={() => setEditing(workspace)}
                    >
                      <Pencil />
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      className="hover:bg-red-50 hover:text-red-700"
                      aria-label={`Delete ${workspace.name}`}
                      onClick={() => {
                        remove.reset();
                        setDeleting(workspace);
                      }}
                    >
                      <Trash2 />
                    </Button>
                  </div>
                )}
              </CardFooter>
            </Card>
          </li>
        ))}
      </ul>

      {editing && (
        <WorkspaceForm
          workspace={editing === "new" ? undefined : editing}
          onClose={() => setEditing(null)}
        />
      )}
      {deleting && (
        <ConfirmDelete
          title="Delete workspace?"
          message={`“${deleting.name}” and its notebooks, sources and conversations will be permanently deleted.`}
          pending={remove.isPending}
          error={remove.error}
          onClose={() => setDeleting(null)}
          onConfirm={() => remove.mutate(deleting.id, { onSuccess: () => setDeleting(null) })}
        />
      )}
    </main>
  );
}
