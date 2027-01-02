import { useForm } from "react-hook-form";
import { ErrorAlert } from "@/components/ErrorAlert";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useCreateWorkspace, useUpdateWorkspace } from "@/hooks/useWorkspaces";
import type { Workspace, WorkspaceInput } from "@/types/workspace";

type Props = { workspace?: Workspace; onClose: () => void; onSaved: () => void };

export function WorkspaceForm({ workspace, onClose, onSaved }: Props) {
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
    save.mutate({ name: data.name.trim(), slug: data.slug.trim() }, { onSuccess: onSaved });
  }

  return (
    <Dialog open onOpenChange={() => { if (!save.isPending) onClose(); }}>
      <DialogContent showCloseButton={!save.isPending}>
        <DialogHeader>
          <DialogTitle>{workspace ? "Edit workspace" : "New workspace"}</DialogTitle>
        </DialogHeader>
        <form className="grid gap-5" onSubmit={handleSubmit(submit)}>
          <div className="grid gap-2">
            <Label htmlFor="workspace-name">Workspace name</Label>
            <Input
              id="workspace-name"
              placeholder="Machine learning"
              required
              pattern=".*\S.*"
              {...register("name", { onChange: (event) => suggestSlug(event.target.value) })}
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="workspace-slug">Slug</Label>
            <Input
              id="workspace-slug"
              placeholder="machine-learning"
              aria-describedby="slug-hint"
              required
              pattern=".*\S.*"
              {...register("slug")}
            />
            <p id="slug-hint" className="text-sm text-muted-foreground">
              A unique short name for your workspace.
            </p>
          </div>
          {save.error && <ErrorAlert message={save.error.message} />}
          <DialogFooter>
            <Button type="button" variant="outline" disabled={save.isPending} onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={save.isPending}>
              {save.isPending ? "Saving…" : workspace ? "Save changes" : "Create workspace"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
