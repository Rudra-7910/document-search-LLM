import { useForm } from "react-hook-form";
import { Dialog } from "@/components/Dialog";
import { useCreateWorkspace, useUpdateWorkspace } from "@/hooks/useWorkspaces";
import type { Workspace, WorkspaceInput } from "@/types/workspace";

type Props = { workspace?: Workspace; onClose: () => void };

export function WorkspaceForm({ workspace, onClose }: Props) {
  const create = useCreateWorkspace();
  const update = useUpdateWorkspace(workspace?.id ?? "");
  const save = workspace ? update : create;
  const {
    register,
    handleSubmit,
    setValue,
    formState: { dirtyFields },
  } = useForm<WorkspaceInput>({
    defaultValues: { name: workspace?.name, slug: workspace?.slug },
  });

  // Suggest a slug for a new workspace until the user edits it themselves.
  function suggestSlug(name: string) {
    if (workspace || dirtyFields.slug) return;
    setValue(
      "slug",
      name
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, ""),
    );
  }

  function submit(data: WorkspaceInput) {
    save.mutate({ name: data.name.trim(), slug: data.slug.trim() }, { onSuccess: onClose });
  }

  return (
    <Dialog title={workspace ? "Edit workspace" : "New workspace"} onClose={onClose}>
      <form className="grid gap-5" onSubmit={handleSubmit(submit)}>
        <label className="font-medium">
          Workspace name
          <input
            className="field"
            placeholder="Machine learning"
            required
            pattern=".*\S.*"
            {...register("name", { onChange: (event) => suggestSlug(event.target.value) })}
          />
        </label>
        <label className="font-medium">
          Slug
          <input
            className="field"
            placeholder="machine-learning"
            required
            pattern=".*\S.*"
            {...register("slug")}
          />
          <span className="mt-1 block text-sm font-normal text-muted-foreground">
            A unique short name for your workspace.
          </span>
        </label>
        {save.error && (
          <p className="feedback" role="alert">
            {save.error.message}
          </p>
        )}
        <div className="flex justify-end gap-2">
          <button type="button" className="secondary" onClick={onClose}>
            Cancel
          </button>
          <button className="action" disabled={save.isPending}>
            {save.isPending ? "Saving…" : workspace ? "Save changes" : "Create workspace"}
          </button>
        </div>
      </form>
    </Dialog>
  );
}
