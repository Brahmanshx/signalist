"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import { saveOnboardingPreferences } from "@/app/actions/onboarding";
import { OnboardingFields } from "@/components/auth/onboarding-fields";
import { authClient } from "@/lib/auth-client";
import {
  signUpSchema,
  type SignUpFormInput,
  type SignUpInput,
} from "@/lib/validators/auth";

export function SignUpForm() {
  const router = useRouter();
  const [requestError, setRequestError] = useState<string | null>(null);
  const [onboardingIncomplete, setOnboardingIncomplete] = useState(false);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<SignUpFormInput, unknown, SignUpInput>({
    resolver: zodResolver(signUpSchema),
    defaultValues: {
      investmentGoals: [],
      adminUpdates: false,
    },
  });

  async function onSubmit(values: SignUpInput) {
    setRequestError(null);
    setOnboardingIncomplete(false);
    let accountCreated = false;

    try {
      const { error } = await authClient.signUp.email({
        name: values.name,
        email: values.email,
        password: values.password,
      });

      if (error) {
        setRequestError(error.message ?? "The account could not be created.");
        return;
      }

      accountCreated = true;
      const profile = await saveOnboardingPreferences({
        country: values.country,
        investmentGoals: values.investmentGoals,
        riskTolerance: values.riskTolerance,
        preferredIndustry: values.preferredIndustry,
        adminUpdates: values.adminUpdates,
      });

      if (!profile.success) {
        setOnboardingIncomplete(true);
        setRequestError(
          `Your account was created, but preferences were not saved. ${profile.message}`,
        );
        return;
      }

      router.replace("/dashboard");
      router.refresh();
    } catch (error) {
      setOnboardingIncomplete(accountCreated);
      setRequestError(
        error instanceof Error
          ? accountCreated
            ? `Your account was created, but preferences could not be saved. ${error.message}`
            : error.message
          : "The account could not be created. Please try again.",
      );
    }
  }

  return (
    <div className="w-full max-w-xl rounded-2xl border border-border bg-surface p-6 shadow-2xl shadow-black/20 sm:p-8">
      <div className="mb-7">
        <p className="mb-2 text-sm font-medium text-accent">Start tracking</p>
        <h1 className="text-2xl font-semibold tracking-tight">
          Create your account
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Set up your account and personalize your market experience.
        </p>
      </div>

      <form className="space-y-5" onSubmit={handleSubmit(onSubmit)} noValidate>
        <div>
          <label className="mb-2 block text-sm font-medium" htmlFor="name">
            Name
          </label>
          <input
            autoComplete="name"
            className="w-full rounded-lg border border-border bg-background px-3 py-2.5 text-foreground outline-none focus-visible:ring-2 focus-visible:ring-accent"
            id="name"
            {...register("name")}
            aria-invalid={Boolean(errors.name)}
          />
          {errors.name?.message && (
            <p className="mt-1 text-sm text-negative" role="alert">
              {errors.name.message}
            </p>
          )}
        </div>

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
            autoComplete="new-password"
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

        <OnboardingFields
          registrations={{
            country: register("country"),
            investmentGoals: register("investmentGoals"),
            riskTolerance: register("riskTolerance"),
            preferredIndustry: register("preferredIndustry"),
            adminUpdates: register("adminUpdates"),
          }}
          errors={{
            country: errors.country?.message,
            investmentGoals: errors.investmentGoals?.message,
            riskTolerance: errors.riskTolerance?.message,
            preferredIndustry: errors.preferredIndustry?.message,
          }}
        />

        {requestError && (
          <p className="rounded-lg border border-negative/40 bg-negative/10 p-3 text-sm text-negative" role="alert">
            {requestError}
            {onboardingIncomplete && (
              <>
                {" "}
                <Link className="font-semibold underline" href="/onboarding">
                  Continue onboarding
                </Link>
              </>
            )}
          </p>
        )}

        <button
          className="w-full rounded-lg bg-accent px-4 py-2.5 font-semibold text-background transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
          disabled={isSubmitting}
          type="submit"
        >
          {isSubmitting ? "Creating account…" : "Create account"}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-muted-foreground">
        Already have an account?{" "}
        <Link className="font-medium text-accent hover:underline" href="/sign-in">
          Sign in
        </Link>
      </p>
    </div>
  );
}
