import { MessageSquareText, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { ChatSummary } from "@/types/chat";

type Props = {
  chats: ChatSummary[];
  currentId: string;
  onChoose: (id: string) => void;
  disabled: boolean;
};

export function ChatHistory({ chats, currentId, onChoose, disabled }: Props) {
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-5">
      <Button variant="outline" onClick={() => onChoose("")} disabled={disabled} className="bg-white">
        <Plus /> New chat
      </Button>
      <div className="min-h-0 overflow-y-auto">
        <h2 className="mb-3 px-2 text-xs font-semibold tracking-wider text-muted-foreground uppercase">Your chats</h2>
        {!chats.length && <p className="px-2 text-sm leading-relaxed text-muted-foreground">Your conversations will appear here.</p>}
        <ul className="space-y-1">
          {chats.map((chat) => (
            <li key={chat.id}>
              <button
                className="flex w-full items-start gap-2.5 rounded-xl p-2.5 text-left text-sm hover:bg-muted aria-current:bg-violet-100 aria-current:text-violet-950"
                aria-current={chat.id === currentId ? "true" : undefined}
                onClick={() => onChoose(chat.id)} disabled={disabled}>
                <MessageSquareText className="mt-0.5 size-4 shrink-0" />
                <span className="min-w-0">
                  <span className="line-clamp-2 font-medium wrap-anywhere">{chat.title}</span>
                  <span className="mt-1 block text-xs text-muted-foreground">
                    {new Date(chat.updatedAt).toLocaleDateString("en", { month: "short", day: "numeric" })}
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
