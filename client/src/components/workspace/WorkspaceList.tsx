"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowUpRight, Folder, Pencil, Plus, Trash2 } from "lucide-react";
import { useWorkspaces, useDeleteWorkspace } from "@/hooks/useWorkspaces";
import type { Workspace } from "@/types/workspace";
import { ConfirmDelete } from "@/components/Dialog";
import { WorkspaceForm } from "./WorkspaceForm";

const colors = ["#cbbfff", "#fee28a", "#b7e7c3", "#ffbdaa"];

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
          <button className="action" onClick={() => setEditing("new")}>
            <Plus size={18} /> New workspace
          </button>
        )}
      </div>

      {isPending && <p role="status">Loading workspaces…</p>}
      {isError && (
        <p className="feedback" role="alert">
          Couldn’t load workspaces.{" "}
          <button className="underline" onClick={() => refetch()}>
            Retry
          </button>
        </p>
      )}
      {data?.length === 0 && (
        <div className="paper flex flex-col items-center rounded-3xl px-6 py-10 text-center">
          <Image src="/notebook.svg" width={220} height={220} alt="" />
          <h2 className="mt-3 text-2xl font-bold">Your first workspace</h2>
          <p className="mt-2 mb-5">Keep notes, links and PDFs together for one topic.</p>
          <button className="action" onClick={() => setEditing("new")}>
            Create a workspace
          </button>
        </div>
      )}

      <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {data?.map((workspace, index) => (
          <li key={workspace.id} className="flex flex-col rounded-2xl border bg-white p-5">
            <Link className="group grow" href={`/workspaces/${workspace.id}`}>
              <div className="flex items-center justify-between">
                <Folder size={46} strokeWidth={1.4} fill={colors[index % colors.length]} />
                <ArrowUpRight
                  className="transition group-hover:translate-x-1 group-hover:-translate-y-1"
                  size={22}
                />
              </div>
              <h2 className="mt-6 text-xl font-bold wrap-anywhere">{workspace.name}</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                {workspace.notebooks.length}{" "}
                {workspace.notebooks.length === 1 ? "notebook" : "notebooks"}
              </p>
            </Link>
            <div className="mt-5 flex min-h-12 items-center justify-between border-t pt-3">
              <span className="text-sm text-muted-foreground">
                {workspace.role === "OWNER" ? "Owner" : "Member"}
              </span>
              {workspace.role === "OWNER" && (
                <div className="flex">
                  <button
                    className="icon-button"
                    aria-label={`Edit ${workspace.name}`}
                    onClick={() => setEditing(workspace)}
                  >
                    <Pencil size={17} />
                  </button>
                  <button
                    className="icon-button"
                    aria-label={`Delete ${workspace.name}`}
                    onClick={() => {
                      remove.reset();
                      setDeleting(workspace);
                    }}
                  >
                    <Trash2 size={17} />
                  </button>
                </div>
              )}
            </div>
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
