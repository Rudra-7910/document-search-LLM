import { useState } from "react";
import { ChevronDown, Library } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { SourceIcon } from "@/components/sources/SourceInfo";
import type { Source } from "@/types/source";

type Props = {
  sources: Source[];
  selected: string[] | null;
  onChange: (ids: string[] | null) => void;
  disabled: boolean;
};

export function ChatSources({ sources, selected, onChange, disabled }: Props) {
  const [open, setOpen] = useState(false);
  const ids = sources.map((source) => source.id);
  const active = selected ? ids.filter((id) => selected.includes(id)) : ids;

  function toggle(id: string) {
    const next = active.includes(id) ? active.filter((item) => item !== id) : [...active, id];
    onChange(next.length === ids.length ? null : next);
  }

  return (
    <>
      <Button type="button" variant="ghost" size="sm" disabled={disabled} onClick={() => setOpen(true)}
        className="text-muted-foreground">
        <Library />{active.length} {active.length === 1 ? "source" : "sources"} <ChevronDown />
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Search these sources</DialogTitle></DialogHeader>
          <div className="flex items-center justify-between">
            <span>{active.length} of {sources.length} selected</span>
            <Button variant="link" onClick={() => onChange(active.length === ids.length ? [] : null)}>
              {active.length === ids.length ? "Clear all" : "Select all"}
            </Button>
          </div>
          <div className="grid gap-2">
            {sources.map((source) => (
              <label className="flex cursor-pointer items-center gap-3 rounded-xl border p-3" key={source.id}>
                <Checkbox checked={active.includes(source.id)} onCheckedChange={() => toggle(source.id)} />
                <SourceIcon type={source.type} />
                <span className="wrap-anywhere">{source.title}</span>
              </label>
            ))}
          </div>
          <Button onClick={() => setOpen(false)}>Done</Button>
        </DialogContent>
      </Dialog>
    </>
  );
}
