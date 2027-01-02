import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import type { Source } from "@/types/source";
import { sourceInfo, SourceIcon, SourceStatus } from "./SourceInfo";

type Props = {
  source: Source;
  notebook: string;
  isOwner: boolean;
  selected: boolean;
  atLimit: boolean;
  onSelect: () => void;
  onOpen: () => void;
  onDelete: () => void;
};

export function SourceRow({ source, notebook, isOwner, selected, atLimit, onSelect, onOpen, onDelete }: Props) {
  return (
    <li className={`flex items-center gap-2 px-3 py-1 transition-colors sm:gap-4 sm:px-5 ${selected ? "bg-violet-50" : "hover:bg-stone-50"}`}>
      {isOwner && (
        <Checkbox
          className="border-stone-300 bg-white"
          aria-label={`Select ${source.title}`}
          checked={selected}
          disabled={atLimit && !selected}
          onCheckedChange={onSelect}
        />
      )}
      <button
        type="button"
        className="flex min-w-0 flex-1 items-center gap-3 rounded-lg py-3 text-left"
        onClick={onOpen}
      >
        <SourceIcon type={source.type} />
        <span className="min-w-0 flex-1">
          <span className="block truncate font-semibold tracking-tight">{source.title}</span>
          <span className="block truncate text-sm text-muted-foreground">
            {sourceInfo(source.type).label} · {notebook}
          </span>
          <span className="mt-1 block sm:hidden"><SourceStatus source={source} /></span>
        </span>
        <time className="hidden w-32 text-sm text-muted-foreground md:block" dateTime={source.createdAt}>
          {new Date(source.createdAt).toLocaleDateString("en", { month: "short", day: "numeric", year: "numeric" })}
        </time>
        <span className="hidden w-40 text-right sm:block"><SourceStatus source={source} /></span>
      </button>
      {isOwner && (
        <Button
          variant="ghost"
          size="icon"
          className="text-muted-foreground hover:bg-red-50 hover:text-red-700"
          aria-label={`Delete ${source.title}`}
          onClick={onDelete}
        >
          <Trash2 />
        </Button>
      )}
    </li>
  );
}
