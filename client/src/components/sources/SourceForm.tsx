import { useState, type FormEvent } from "react";
import { ErrorAlert } from "@/components/ErrorAlert";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";
import { useCreateSource } from "@/hooks/useSources";
import type { SourceType } from "@/types/source";
import type { Workspace } from "@/types/workspace";

type Props = { workspace: Workspace; onClose: () => void };

export function SourceForm({ workspace, onClose }: Props) {
  const create = useCreateSource(workspace.id);
  const [type, setType] = useState<SourceType>("Text");
  const isLink = type === "URL" || type === "PDF";

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const notebookId = String(form.get("notebookId"));
    const title = String(form.get("title")).trim() || undefined;

    // The server accepts either a link or text. Preserve indentation in Markdown.
    const input = isLink
      ? { url: String(form.get("url")).trim() }
      : { content: String(form.get("content")) };
    create.mutate({ notebookId, type, title, ...input }, { onSuccess: onClose });
  }

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Add source</DialogTitle>
        </DialogHeader>
        <form className="grid gap-5" onSubmit={submit}>
          <div className="grid gap-5 sm:grid-cols-2">
            <div className="grid min-w-0 gap-2">
              <Label htmlFor="notebook">Notebook</Label>
              <NativeSelect id="notebook" name="notebookId" required>
                {workspace.notebooks.map((item) => (
                  <NativeSelectOption key={item.id} value={item.id}>
                    {item.title}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="source-type">Source type</Label>
              <NativeSelect
                id="source-type"
                value={type}
                onChange={(event) => setType(event.target.value as SourceType)}
              >
                <NativeSelectOption value="Text">Text</NativeSelectOption>
                <NativeSelectOption value="MarkDown">Markdown</NativeSelectOption>
                <NativeSelectOption value="URL">Web link</NativeSelectOption>
                <NativeSelectOption value="PDF">PDF link</NativeSelectOption>
              </NativeSelect>
            </div>
          </div>
          <div className="grid gap-2">
            <Label htmlFor="source-title">
              Title <span className="font-normal text-muted-foreground">(optional)</span>
            </Label>
            <Input id="source-title" name="title" placeholder="Give this source a name" />
          </div>
          {isLink ? (
            <div className="grid gap-2">
              <Label htmlFor="source-url">{type === "PDF" ? "PDF URL" : "Website URL"}</Label>
              <Input id="source-url" type="url" name="url" required placeholder="https://…" />
            </div>
          ) : (
            <div className="grid gap-2">
              <Label htmlFor="source-content">{type === "Text" ? "Text" : "Markdown"}</Label>
              <Textarea
                id="source-content"
                name="content"
                className="min-h-32 max-h-60"
                maxLength={500000}
                required
                placeholder="Paste your notes here…"
              />
            </div>
          )}
          {create.error && <ErrorAlert message={create.error.message} />}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={create.isPending}>
              {create.isPending ? "Adding…" : "Add source"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
