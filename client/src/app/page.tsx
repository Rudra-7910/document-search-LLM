import { NotebookText } from "lucide-react";

export default function Home() {
  return (
    <main className="grid min-h-dvh place-items-center">
      <h1 className="flex items-center gap-3 font-heading text-3xl font-semibold tracking-tight">
        <NotebookText
          aria-hidden="true"
          className="size-11 rounded-lg bg-primary p-2.5 text-primary-foreground"
        />
        Notebook LLM
      </h1>
    </main>
  );
}
