import Image from "next/image";
import { redirect } from "next/navigation";
import { Brand } from "@/components/Brand";
import { getUser } from "@/lib/session";
import { GoogleSignIn } from "./GoogleSignIn";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  if (await getUser()) redirect("/workspaces");
  const { error } = await searchParams;

  return (
    <main className="mx-auto grid min-h-dvh max-w-[1720px] grid-rows-[auto_auto_1fr] gap-5 p-5 md:grid-cols-2 md:grid-rows-[auto_1fr] md:gap-0 md:p-6">
      <header className="px-1 md:pt-5 md:pl-8 lg:pl-12">
        <Brand />
      </header>
      <div className="paper relative grid h-[30dvh] min-h-44 place-items-center overflow-hidden rounded-[28px] bg-[#d7ceff] md:col-start-2 md:row-span-2 md:row-start-1 md:h-auto">
        <Image src="/notebook.svg" alt="" fill loading="eager" className="object-contain md:p-[3%]" />
      </div>
      <section className="flex items-center justify-center px-2 py-6 md:px-10 md:pb-24">
        <div className="w-full max-w-[460px]">
          <h1 className="text-[clamp(2.5rem,4.9vw,4.9rem)] leading-[1.03] font-bold tracking-[-0.06em]">
            Your research,<br />
            in <span className="relative isolate inline-block">one place.
              <svg viewBox="0 0 300 22" aria-hidden="true" className="absolute -bottom-[0.14em] left-0 -z-10 w-full" preserveAspectRatio="none">
                <path d="M5 16Q126 -1 294 9L287 17Q142 11 8 22Z" fill="#ffd962" />
              </svg>
            </span>
          </h1>
          <p className="mt-6 max-w-[395px] text-lg leading-relaxed text-pretty text-muted-foreground">
            Organize PDFs, websites, YouTube transcripts and notes by topic in your own workspaces.
          </p>
          <div className="max-w-[390px]">
            <GoogleSignIn failed={Boolean(error)} />
          </div>
        </div>
      </section>
    </main>
  );
}
