import Link from "next/link";
import Image from "next/image";
import { buttonVariants } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="grid min-h-dvh place-content-center justify-items-center gap-4 px-6 text-center">
      <Image src="/notebook.svg" alt="" width={190} height={190} />
      <h1 className="page-title">Page not found</h1>
      <p className="text-muted-foreground">This page may have moved or the link may be incomplete.</p>
      <Link className={buttonVariants({ size: "lg" })} href="/">Go to Notebook LLM</Link>
    </main>
  );
}
