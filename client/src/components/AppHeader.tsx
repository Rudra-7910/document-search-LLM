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
      <div className="page-width flex h-20 items-center justify-between gap-3">
        <Link href="/workspaces" className="flex">
          <Brand />
        </Link>
        <div className="flex items-center gap-3">
          <span className="hidden max-w-48 truncate text-sm font-medium sm:block">{name}</span>
          <Button variant="outline" onClick={() => logout.mutate()} disabled={logout.isPending}>
            <LogOut /> {logout.isPending ? "Signing out…" : "Sign out"}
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
