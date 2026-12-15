"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import { authClient } from "@/lib/auth-client";
import { signInSchema, type SignInInput } from "@/lib/validators/auth";

export function SignInForm({ googleEnabled }: { googleEnabled: boolean }) {
  const router = useRouter();
  const [requestError, setRequestError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<SignInInput>({
    resolver: zodResolver(signInSchema),
  });

  async function onSubmit(values: SignInInput) {
    setRequestError(null);

    try {
      const { error } = await authClient.signIn.email(values);
      if (error) {
        setRequestError(error.message ?? "Sign in was not accepted.");
        return;
      }

      router.replace("/dashboard");
      router.refresh();
    } catch (error) {
      setRequestError(
        error instanceof Error
          ? error.message
          : "The sign-in request could not be completed.",
      );
    }
  }

  async function signInWithGoogle() {
    setRequestError(null);

    try {
      const { error } = await authClient.signIn.social({
        provider: "google",
        callbackURL: "/dashboard",
      });

      if (error) {
        setRequestError(error.message ?? "Google sign-in could not be started.");
      }
    } catch (error) {
      setRequestError(
        error instanceof Error
          ? error.message
          : "Google sign-in could not be started.",
      );
    }
  }

  return (
    <div className="w-full max-w-md rounded-2xl border border-border bg-surface p-6 shadow-2xl shadow-black/20 sm:p-8">
      <div className="mb-7">
        <p className="mb-2 text-sm font-medium text-accent">Welcome back</p>
        <h1 className="text-2xl font-semibold tracking-tight">Sign in</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Sign in to continue to your Signalist dashboard.
        </p>
      </div>

      <form className="space-y-4" onSubmit={handleSubmit(onSubmit)} noValidate>
        <div>
          <label className="mb-2 block text-sm font-medium" htmlFor="email">
            Email
          </label>
          <input
            autoComplete="email"
            className="w-full rounded-lg border border-border bg-background px-3 py-2.5 text-foreground outline-none focus-visible:ring-2 focus-visible:ring-accent"
            id="email"
            type="email"
            {...register("email")}
            aria-invalid={Boolean(errors.email)}
          />
          {errors.email?.message && (
            <p className="mt-1 text-sm text-negative" role="alert">
              {errors.email.message}
            </p>
          )}
        </div>

        <div>
          <label className="mb-2 block text-sm font-medium" htmlFor="password">
            Password
          </label>
          <input
            autoComplete="current-password"
            className="w-full rounded-lg border border-border bg-background px-3 py-2.5 text-foreground outline-none focus-visible:ring-2 focus-visible:ring-accent"
            id="password"
            type="password"
            {...register("password")}
            aria-invalid={Boolean(errors.password)}
          />
          {errors.password?.message && (
            <p className="mt-1 text-sm text-negative" role="alert">
              {errors.password.message}
            </p>
          )}
        </div>

        {requestError && (
          <p className="rounded-lg border border-negative/40 bg-negative/10 p-3 text-sm text-negative" role="alert">
            {requestError}
          </p>
        )}

        <button
          className="w-full rounded-lg bg-accent px-4 py-2.5 font-semibold text-background transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
          disabled={isSubmitting}
          type="submit"
        >
          {isSubmitting ? "Signing in…" : "Sign in"}
        </button>
      </form>

      {googleEnabled && (
        <>
          <div className="my-5 flex items-center gap-3 text-xs text-muted-foreground">
            <span className="h-px flex-1 bg-border" />
            or continue with
            <span className="h-px flex-1 bg-border" />
          </div>
          <button
            className="w-full rounded-lg border border-border bg-surface-raised px-4 py-2.5 text-sm font-medium transition-colors hover:bg-border"
            onClick={signInWithGoogle}
            type="button"
          >
            Continue with Google
          </button>
        </>
      )}

      <p className="mt-6 text-center text-sm text-muted-foreground">
        New to Signalist?{" "}
        <Link className="font-medium text-accent hover:underline" href="/sign-up">
          Create an account
        </Link>
      </p>
    </div>
  );
}
