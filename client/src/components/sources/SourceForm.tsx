import { useState, type FormEvent } from "react";
import { Link2, Upload } from "lucide-react";
import { ErrorAlert } from "@/components/ErrorAlert";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";
import { useCreateSource } from "@/hooks/useSources";
import type { SourceInput, SourceType } from "@/types/source";
import type { Workspace } from "@/types/workspace";
import { sourceTypes, SourceIcon, sourceInfo } from "./SourceInfo";

type Props = {
  workspace: Workspace;
  notebookId: string;
  onClose: () => void;
};

export function SourceForm({ workspace, notebookId, onClose }: Props) {
  const create = useCreateSource(workspace.id);
  const [type, setType] = useState<SourceType>("URL");
  const [pdfMode, setPdfMode] = useState<"file" | "link">("file");
  const [error, setError] = useState("");
  const isText = type === "MarkDown" || type === "Text";
  const isUpload = type === "PDF" && pdfMode === "file";
  const submitLabel = isUpload ? "Upload PDF" : "Add source";
  const pendingLabel = isUpload ? "Uploading…" : "Adding…";

  function changePdfMode(mode: "file" | "link") {
    setPdfMode(mode);
    setError("");
    create.reset();
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const input: SourceInput = {
      type,
      notebookId: String(form.get("notebookId")),
      title: String(form.get("title")).trim() || undefined,
    };

    // Keep the user's original spacing in notes and Markdown.
    if (isText) {
      input.content = String(form.get("content"));
      if (!input.content.trim()) return setError("Paste some text to continue.");
    } else if (isUpload) {
      const file = form.get("file");
      if (!(file instanceof File) || !file.size) return setError("Choose a non-empty PDF file.");
      if (!file.name.toLowerCase().endsWith(".pdf")) return setError("Choose a PDF file.");
      if (file.size > 10 * 1024 * 1024) return setError("The PDF must be 10 MB or smaller.");
      input.file = file;
    } else {
      input.url = String(form.get("url")).trim();
      if (!/^https?:\/\//i.test(input.url)) return setError("Use a link starting with https:// or http://.");
    }
    if (type === "YouTube") input.language = String(form.get("language")).trim() || undefined;

    setError("");
    create.mutate(input, { onSuccess: onClose });
  }

  return (
    <Dialog open onOpenChange={() => { if (!create.isPending) onClose(); }}>
      <DialogContent className="sm:max-w-[560px]" showCloseButton={!create.isPending}>
        <DialogHeader>
          <DialogTitle className="text-2xl tracking-tight">Add a source</DialogTitle>
        </DialogHeader>
        <form className="grid min-w-0 gap-5" onSubmit={submit}>
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-5" role="group" aria-label="Source type">
            {sourceTypes.map((item) => (
              <Button
                key={item.type}
                type="button"
                variant="outline"
                className="h-auto flex-col gap-2 rounded-xl bg-white px-1 py-3 text-xs aria-pressed:border-violet-500 aria-pressed:bg-violet-50 aria-pressed:ring-1 aria-pressed:ring-violet-500"
                aria-pressed={type === item.type}
                disabled={create.isPending}
                onClick={() => {
                  setType(item.type);
                  setError("");
                  create.reset();
                }}
              >
                <SourceIcon type={item.type} />
                {item.label}
              </Button>
            ))}
          </div>
          {type === "PDF" && (
            <div className="grid grid-cols-2 gap-1 rounded-xl bg-muted p-1" role="group" aria-label="PDF source">
              <Button type="button" variant={isUpload ? "outline" : "ghost"} aria-pressed={isUpload}
                disabled={create.isPending} onClick={() => changePdfMode("file")}>
                <Upload /> Upload file
              </Button>
              <Button type="button" variant={isUpload ? "ghost" : "outline"} aria-pressed={!isUpload}
                disabled={create.isPending} onClick={() => changePdfMode("link")}>
                <Link2 /> PDF link
              </Button>
            </div>
          )}
          {isUpload && (
            <div className="grid min-w-0 gap-2">
              <Label htmlFor="source-file">PDF file</Label>
              <Input
                id="source-file"
                name="file"
                type="file"
                accept=".pdf,application/pdf"
                required
                disabled={create.isPending}
                aria-describedby="pdf-hint"
                className="h-auto cursor-pointer truncate p-2 file:mr-3 file:h-8 file:cursor-pointer file:rounded-lg file:bg-violet-100 file:px-3 file:text-violet-900"
                onChange={() => { setError(""); create.reset(); }}
              />
              <p id="pdf-hint" className="text-muted-foreground">One PDF up to 10 MB. Choose a file with selectable text.</p>
            </div>
          )}
          {isText && (
            <div className="grid gap-2">
              <Label htmlFor="source-content">{sourceInfo(type).label}</Label>
              <Textarea
                id="source-content"
                name="content"
                className="max-h-52 min-h-36"
                maxLength={500000}
                required
                placeholder={type === "MarkDown" ? "# Paste Markdown here" : "Paste or write your notes here…"}
              />
            </div>
          )}
          {!isText && !isUpload && (
            <div className="grid gap-2">
              <Label htmlFor="source-url">{sourceInfo(type).label} URL</Label>
              <Input
                id="source-url"
                name="url"
                type="url"
                required
                placeholder={type === "YouTube" ? "https://www.youtube.com/watch?v=…" : "https://…"}
              />
              {type === "PDF" && <p className="text-muted-foreground">Use a public link to a PDF that opens without signing in.</p>}
              {type === "YouTube" && (
                <>
                  <Label className="mt-2" htmlFor="language">Caption language (optional)</Label>
                  <Input id="language" name="language" maxLength={35} placeholder="Language code, e.g. en or hi" />
                  <p className="text-muted-foreground">Choose a video with captions available.</p>
                </>
              )}
            </div>
          )}
          <div className="grid min-w-0 gap-2">
            <Label htmlFor="source-title">Title (optional)</Label>
            <Input id="source-title" name="title" placeholder={isUpload ? "Uses the file name if left blank" : "Give this source a name"} />
          </div>
          <div className="grid min-w-0 gap-2">
            <Label htmlFor="notebook">Notebook</Label>
            <NativeSelect id="notebook" name="notebookId" required defaultValue={notebookId || workspace.notebooks[0]?.id}>
              {workspace.notebooks.map((item) => (
                <NativeSelectOption key={item.id} value={item.id}>{item.title}</NativeSelectOption>
              ))}
            </NativeSelect>
          </div>
          {error && <ErrorAlert message={error} />}
          {!error && create.error && <ErrorAlert message={create.error.message} />}
          <DialogFooter>
            <Button type="button" variant="outline" disabled={create.isPending} onClick={onClose}>Cancel</Button>
            <Button type="submit" disabled={create.isPending}>
              {create.isPending ? pendingLabel : submitLabel}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
