"use client";

import Link from "next/link";
import { LogOut } from "lucide-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { signOut } from "@/lib/auth-client";
import { Brand } from "./Brand";
import { Button } from "@/components/ui/button";
import { ErrorAlert } from "./ErrorAlert";

export function AppHeader({ name }: { name: string }) {
  const client = useQueryClient();
  const logout = useMutation({
    mutationFn: signOut,
    onSuccess: () => {
      // Clear private data before another account signs in on this device.
      client.clear();
      window.location.replace("/login");
    },
  });

  return (
    <header className="border-b bg-white">
      <div className="page-width flex h-[72px] items-center justify-between gap-3">
        <Link href="/workspaces" className="flex" aria-label="Notebook LLM workspaces">
          <Brand />
        </Link>
        <div className="flex items-center gap-2 sm:gap-3">
          <span title={name} className="grid size-9 place-items-center rounded-full bg-[#e4ddff] text-sm font-bold text-[#413174]">
            {name.trim().slice(0, 1).toUpperCase()}
          </span>
          <span className="hidden max-w-48 truncate text-sm font-semibold sm:block">{name}</span>
          <span className="mx-1 hidden h-5 border-l sm:block" />
          <Button variant="ghost" aria-label="Sign out" className="px-2 text-muted-foreground" onClick={() => logout.mutate()} disabled={logout.isPending}>
            <LogOut /> <span className="hidden sm:inline">{logout.isPending ? "Signing out…" : "Sign out"}</span>
          </Button>
        </div>
      </div>
      {logout.isError && (
        <div className="page-width pb-4">
          <ErrorAlert message="Couldn’t sign out. Please try again." />
        </div>
      )}
    </header>
  );
}
