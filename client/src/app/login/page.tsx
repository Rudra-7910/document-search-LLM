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
    <main className="grid min-h-dvh grid-rows-[auto_auto_1fr] p-5 md:grid-cols-2 md:grid-rows-[auto_1fr] md:p-6">
      <header className="px-2 pb-5 md:pl-7 md:pt-5 lg:pl-10">
        <Brand />
      </header>
      <div className="paper relative grid h-[32dvh] min-h-44 place-items-center overflow-hidden rounded-[28px] md:col-start-2 md:row-span-2 md:row-start-1 md:h-auto">
        <Image src="/notebook.svg" alt="" fill loading="eager" className="object-contain md:p-[4%]" />
      </div>
      <section className="flex items-center justify-center px-2 py-10 md:px-8 md:pb-28">
        <div className="w-full max-w-[390px]">
          <h1 className="text-[clamp(2.35rem,4vw,3.5rem)] leading-tight font-bold tracking-[-0.055em]">
            Welcome back
          </h1>
          <p className="mt-3 text-lg text-pretty text-muted-foreground">
            Sign in to access your workspaces and sources.
          </p>
          <GoogleSignIn failed={Boolean(error)} />
        </div>
      </section>
    </main>
  );
}
