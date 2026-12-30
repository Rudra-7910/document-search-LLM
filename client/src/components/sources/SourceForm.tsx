import { useState, type FormEvent } from "react";
import { Dialog } from "@/components/Dialog";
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
    <Dialog title="Add source" onClose={onClose}>
      <form className="grid gap-4 font-medium" onSubmit={submit}>
        <label>
          Notebook
          <select name="notebookId" className="field" required>
            {workspace.notebooks.map((item) => (
              <option key={item.id} value={item.id}>
                {item.title}
              </option>
            ))}
          </select>
        </label>
        <label>
          Source type
          <select
            className="field"
            value={type}
            onChange={(event) => setType(event.target.value as SourceType)}
          >
            <option value="Text">Text</option>
            <option value="MarkDown">Markdown</option>
            <option value="URL">Web link</option>
            <option value="PDF">PDF link</option>
          </select>
        </label>
        <label>
          Title <span className="text-sm font-normal text-muted-foreground">(optional)</span>
          <input name="title" className="field" placeholder="Give this source a name" />
        </label>
        {isLink ? (
          <label>
            {type === "PDF" ? "PDF URL" : "Website URL"}
            <input type="url" name="url" className="field" required placeholder="https://…" />
          </label>
        ) : (
          <label>
            {type === "Text" ? "Text" : "Markdown"}
            <textarea
              name="content"
              className="field"
              rows={6}
              maxLength={500000}
              required
              placeholder="Paste your notes here…"
            />
          </label>
        )}
        {create.error && (
          <p className="feedback" role="alert">
            {create.error.message}
          </p>
        )}
        <div className="flex justify-end gap-2">
          <button type="button" className="secondary" onClick={onClose}>
            Cancel
          </button>
          <button className="action" disabled={create.isPending}>
            {create.isPending ? "Adding…" : "Add source"}
          </button>
        </div>
      </form>
    </Dialog>
  );
}
