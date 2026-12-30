"use client";

import { Button } from "@/components/ui/button";

export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <main className="grid min-h-dvh place-content-center gap-4 px-6 text-center">
      <h1 className="text-2xl font-bold">We couldn’t load this page.</h1>
      <Button onClick={reset}>Try again</Button>
    </main>
  );
}
