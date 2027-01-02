import { Check, CircleAlert, FileText, Globe, LoaderCircle, Play, Text, FileCode2 } from "lucide-react";
import type { Source, SourceType } from "@/types/source";

// Keep the labels and colors consistent in the form, library and reader.
export const sourceTypes = [
  { type: "URL", label: "Website", icon: Globe, color: "bg-[#e0ebff] text-[#305b9c]" },
  { type: "YouTube", label: "YouTube", icon: Play, color: "bg-[#ffdfdd] text-[#b32d31]" },
  { type: "PDF", label: "PDF", icon: FileText, color: "bg-[#ffe6cb] text-[#a34b10]" },
  { type: "Text", label: "Text", icon: Text, color: "bg-[#dcf3df] text-[#266741]" },
  { type: "MarkDown", label: "Markdown", icon: FileCode2, color: "bg-[#e9e3ff] text-[#6141af]" },
] as const;

export function sourceInfo(type: SourceType) {
  return sourceTypes.find((item) => item.type === type) ?? sourceTypes[3];
}

export function SourceIcon({ type }: { type: SourceType }) {
  const { icon: Icon, color } = sourceInfo(type);
  return (
    <span className={`grid size-10 shrink-0 place-items-center rounded-xl ${color}`}>
      <Icon className="size-5" aria-hidden="true" />
    </span>
  );
}

export function SourceStatus({ source }: { source: Source }) {
  if (source.status === "Ready") {
    return <span className="status bg-emerald-50 text-emerald-800"><Check /> Ready</span>;
  }
  if (source.status === "Failed") {
    return <span className="status bg-red-50 text-red-800"><CircleAlert /> Failed</span>;
  }
  return (
    <span className="status bg-violet-50 text-violet-800">
      <LoaderCircle className="motion-safe:animate-spin" />
      {source.status}{source.indexingProgress > 0 && ` · ${source.indexingProgress}%`}
    </span>
  );
}
