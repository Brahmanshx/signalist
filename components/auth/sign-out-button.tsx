"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { authClient } from "@/lib/auth-client";

export function SignOutButton() {
  const router = useRouter();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSigningOut, setIsSigningOut] = useState(false);

  async function signOut() {
    setIsSigningOut(true);
    setErrorMessage(null);

    try {
      const { error } = await authClient.signOut();
      if (error) {
        setErrorMessage(error.message ?? "Sign out was not accepted.");
        return;
      }

      router.replace("/sign-in");
      router.refresh();
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Sign out could not be completed.",
      );
    } finally {
      setIsSigningOut(false);
    }
  }

  return (
    <div className="flex items-center gap-3">
      {errorMessage && (
        <span className="text-sm text-negative" role="alert">
          {errorMessage}
        </span>
      )}
      <button
        className="rounded-lg border border-border px-3 py-2 text-sm font-medium hover:bg-surface-raised disabled:opacity-60"
        disabled={isSigningOut}
        onClick={signOut}
        type="button"
      >
        {isSigningOut ? "Signing out…" : "Sign out"}
      </button>
    </div>
  );
}
