"use client";

import { useMutation } from "@tanstack/react-query";
import { ErrorAlert } from "@/components/ErrorAlert";
import { Button } from "@/components/ui/button";
import { signInWithGoogle } from "@/lib/auth-client";

export function GoogleSignIn({ failed }: { failed: boolean }) {
  const login = useMutation({ mutationFn: signInWithGoogle });

  return (
    <div className="mt-9 grid gap-4">
      <Button
        className="h-14 w-full gap-3 text-base font-semibold"
        onClick={() => login.mutate()}
        disabled={login.isPending}
      >
        <svg
          viewBox="0 0 24 24"
          width="26"
          height="26"
          className="size-7 rounded-full bg-white p-1"
          aria-hidden="true"
        >
          <path
            fill="#4285F4"
            d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.76h3.57c2.09-1.92 3.27-4.75 3.27-8.09Z"
          />
          <path
            fill="#34A853"
            d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.76a6.6 6.6 0 0 1-9.86-3.46H2.18v2.84A11 11 0 0 0 12 23Z"
          />
          <path
            fill="#FBBC05"
            d="M5.85 14.12a6.62 6.62 0 0 1 0-4.24V7.04H2.18a11 11 0 0 0 0 9.92l3.67-2.84Z"
          />
          <path
            fill="#EA4335"
            d="M12 5.38c1.62 0 3.06.56 4.2 1.64l3.15-3.15A10.55 10.55 0 0 0 12 1a11 11 0 0 0-9.82 6.04l3.67 2.84A6.56 6.56 0 0 1 12 5.38Z"
          />
        </svg>
        {login.isPending ? "Opening Google…" : "Continue with Google"}
      </Button>
      {(failed || login.isError) && !login.isPending && (
        <ErrorAlert message="Sign-in didn't finish. Please try again." />
      )}
      <p className="text-center text-sm text-muted-foreground">
        First time here? We'll create your account.
      </p>
    </div>
  );
}
