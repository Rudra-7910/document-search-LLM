import { useEffect, useRef, useState, type FormEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowUp, BookOpen, History, Lightbulb, ListChecks, LoaderCircle, Pencil, Trash2 } from "lucide-react";
import { ConfirmDelete } from "@/components/ConfirmDelete";
import { ErrorAlert } from "@/components/ErrorAlert";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useChat } from "@/hooks/useChat";
import type { Source } from "@/types/source";
import { ChatSources } from "./ChatSources";
import { ChatHistory } from "./ChatHistory";
import { ChatReply } from "./ChatReply";

const suggestions = [
  { icon: BookOpen, label: "Summarize", prompt: "Summarize the main ideas in these sources." },
  { icon: Lightbulb, label: "Key concepts", prompt: "Explain the most important concepts with examples." },
  { icon: ListChecks, label: "Quiz me", prompt: "Write three practice questions based on these sources." },
];

type Props = { workspaceId: string; notebookId: string; sources: Source[]; processing: boolean };

export function ChatPanel({ workspaceId, notebookId, sources, processing }: Props) {
  const [id, setId] = useState("");
  const [question, setQuestion] = useState("");
  const [selection, setSelection] = useState<string[] | null>(null);
  const [dialog, setDialog] = useState<"history" | "rename" | "delete" | null>(null);
  const { history, thread, send, rename, remove } = useChat(workspaceId, notebookId, id);
  const end = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const title = history.data?.find((item) => item.id === id)?.title || thread.data?.title;
  const selected = selection?.filter((sourceId) => sources.some((source) => source.id === sourceId));
  const hasSources = (selected?.length ?? sources.length) > 0;
  const busy = send.isPending || Boolean(id && thread.isPending);

  // Follow the last turn when a chat opens or a new reply arrives.
  useEffect(() => {
    end.current?.scrollIntoView({ block: "nearest" });
  }, [thread.data, send.isPending]);

  function chooseChat(nextId: string) {
    setId(nextId);
    setDialog(null);
    setQuestion("");
    setSelection(null);
    send.reset();
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || !question.trim() || !hasSources) return;
    send.mutate({ message: question.trim(), conversationId: id || undefined, sourceIds: selected }, {
      onSuccess: (conversation) => {
        setId(conversation.id);
        setQuestion("");
        input.current?.focus();
      },
    });
  }

  const historyList = (
    <ChatHistory chats={history.data ?? []} currentId={id} onChoose={chooseChat} disabled={send.isPending} />
  );

  return (
    <div className="flex min-h-0 flex-1 overflow-hidden rounded-3xl border bg-white shadow-sm">
      <aside className="hidden w-64 shrink-0 flex-col border-r bg-stone-50/80 p-4 md:flex">{historyList}</aside>
      <section className="flex min-w-0 flex-1 flex-col">
        <div className="flex min-h-16 items-center gap-2 border-b px-3 sm:px-6">
          <Button size="icon" variant="ghost" className="md:hidden" aria-label="Chat history" onClick={() => setDialog("history")}>
            <History />
          </Button>
          <h1 className="min-w-0 flex-1 truncate font-semibold tracking-tight">{title || "New chat"}</h1>
          {id && (
            <>
              <Button disabled={busy} size="icon" variant="ghost" aria-label="Rename chat"
                onClick={() => { rename.reset(); setDialog("rename"); }}><Pencil /></Button>
              <Button disabled={busy} size="icon" variant="ghost" aria-label="Delete chat"
                onClick={() => { remove.reset(); setDialog("delete"); }}><Trash2 /></Button>
            </>
          )}
        </div>
        {history.error && <ErrorAlert message="Couldn’t load chat history." onRetry={history.refetch} />}
        <div className="flex min-h-0 flex-1 flex-col overflow-y-auto px-4 py-5 sm:px-8" role="log" aria-label="Conversation">
          {!id && !send.isPending && (
            <div className="m-auto grid justify-items-center gap-4 text-center">
              <Image src="/notebook.svg" width={134} height={112} alt="" className="w-24 sm:w-36" />
              <div>
                <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
                  {sources.length ? "Ask your sources" : processing ? "Preparing your sources" : "Add a source to begin"}
                </h2>
                <p className="mt-2 max-w-sm text-sm leading-relaxed text-muted-foreground">
                  {sources.length ? "Explore your notebook and check the passages behind each answer."
                    : processing ? "Chat will be available when a source finishes indexing."
                    : "Once a source is indexed, you can ask questions about it here."}
                </p>
              </div>
              {sources.length ? (
                <div className="flex flex-wrap justify-center gap-2">
                  {suggestions.map((item) => (
                    <Button key={item.label} size="sm" variant="outline" className="h-9 rounded-full bg-white px-3"
                      onClick={() => { setQuestion(item.prompt); input.current?.focus(); }}>
                      <item.icon className="text-violet-700" /> {item.label}
                    </Button>
                  ))}
                </div>
              ) : (
                <Link href={`/workspaces/${workspaceId}`} className="rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-white">View sources</Link>
              )}
            </div>
          )}
          {id && thread.isPending && <LoaderCircle className="m-auto animate-spin" aria-label="Loading chat" />}
          {thread.error && <ErrorAlert message={thread.error.message} onRetry={thread.refetch} />}
          <div className="mx-auto grid w-full max-w-2xl gap-6">
            {thread.data?.messages.map((message) => message.role === "ASSISTANT" ? (
              <ChatReply key={message.id} message={message} />
            ) : (
              <Question key={message.id} text={message.content} />
            ))}
            {send.isPending && (
              <>
                <Question text={send.variables.message} />
                <div role="status" className="flex items-center gap-2 text-sm text-violet-800">
                  <LoaderCircle className="size-4 animate-spin" /> Searching your sources…
                </div>
              </>
            )}
          </div>
          <div ref={end} />
        </div>
        <div className="mx-auto grid w-full max-w-3xl gap-2 px-3 pb-3 sm:px-8 sm:pb-5">
          {send.error && <ErrorAlert message={send.error.message} />}
          <form onSubmit={submit} className="rounded-2xl border border-violet-200 bg-stone-50/60 p-2 shadow-sm focus-within:ring-2 focus-within:ring-violet-300">
            <Textarea ref={input} value={send.isPending ? "" : question} onChange={(event) => setQuestion(event.target.value)}
              readOnly={busy} disabled={!hasSources || Boolean(thread.error)} maxLength={10000} rows={2}
              aria-label="Ask a question" placeholder={hasSources ? "Ask a question…" : "Select a ready source to chat"}
              className="max-h-32 min-h-14 resize-none border-0 bg-transparent px-2 py-1 shadow-none focus-visible:ring-0"
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
                  event.preventDefault();
                  event.currentTarget.form?.requestSubmit();
                }
              }} />
            <div className="flex items-center justify-between">
              <ChatSources sources={sources} selected={selection} onChange={setSelection} disabled={!sources.length || busy} />
              <Button size="icon" className="rounded-full bg-violet-700 text-white hover:bg-violet-800" type="submit"
                disabled={busy || !hasSources || !question.trim() || Boolean(thread.error)} aria-label="Send question">
                <ArrowUp />
              </Button>
            </div>
          </form>
          <p className="text-center text-xs text-muted-foreground">Check important details against the cited sources.</p>
        </div>
      </section>

      {dialog === "history" && (
        <Dialog open onOpenChange={() => setDialog(null)}>
          <DialogContent><DialogHeader><DialogTitle>Chat history</DialogTitle></DialogHeader>{historyList}</DialogContent>
        </Dialog>
      )}
      {dialog === "rename" && (
        <Dialog open onOpenChange={() => setDialog(null)}>
          <DialogContent>
            <DialogHeader><DialogTitle>Rename chat</DialogTitle></DialogHeader>
            <form className="grid gap-4" onSubmit={(event) => {
              event.preventDefault();
              const name = String(new FormData(event.currentTarget).get("title")).trim();
              if (name) rename.mutate(name, { onSuccess: () => setDialog(null) });
            }}>
              <Input aria-label="Chat title" name="title" required maxLength={100} defaultValue={title} />
              {rename.error && <ErrorAlert message={rename.error.message} />}
              <Button type="submit" disabled={rename.isPending}>Save</Button>
            </form>
          </DialogContent>
        </Dialog>
      )}
      {dialog === "delete" && (
        <ConfirmDelete title="Delete chat?" message="This permanently deletes this conversation and its citations."
          pending={remove.isPending} error={remove.error} onClose={() => setDialog(null)}
          onConfirm={() => remove.mutate(undefined, { onSuccess: () => chooseChat("") })} />
      )}
    </div>
  );
}

function Question({ text }: { text: string }) {
  return (
    <p className="max-w-[88%] justify-self-end rounded-2xl rounded-br-sm bg-violet-100 px-4 py-3 leading-relaxed whitespace-pre-wrap wrap-anywhere">
      {text}
    </p>
  );
}
