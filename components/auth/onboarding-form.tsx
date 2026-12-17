"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import { saveOnboardingPreferences } from "@/app/actions/onboarding";
import { OnboardingFields } from "@/components/auth/onboarding-fields";
import {
  onboardingSchema,
  type OnboardingFormInput,
  type OnboardingInput,
} from "@/lib/validators/auth";

export function OnboardingForm() {
  const router = useRouter();
  const [requestError, setRequestError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<OnboardingFormInput, unknown, OnboardingInput>({
    resolver: zodResolver(onboardingSchema),
    defaultValues: {
      country: "",
      investmentGoals: [],
      adminUpdates: false,
    },
  });

  async function onSubmit(values: OnboardingInput) {
    setRequestError(null);

    try {
      const result = await saveOnboardingPreferences(values);
      if (!result.success) {
        setRequestError(result.message ?? "Your preferences could not be saved.");
        return;
      }

      router.replace("/dashboard");
      router.refresh();
    } catch (error) {
      setRequestError(
        error instanceof Error
          ? error.message
          : "Your preferences could not be saved. Please try again.",
      );
    }
  }

  return (
    <form
      className="w-full max-w-xl space-y-6 rounded-2xl border border-border bg-surface p-6 shadow-2xl shadow-black/20 sm:p-8"
      onSubmit={handleSubmit(onSubmit)}
      noValidate
    >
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
        <p
          className="rounded-lg border border-negative/40 bg-negative/10 p-3 text-sm text-negative"
          role="alert"
        >
          {requestError}
        </p>
      )}

      <button
        className="w-full rounded-lg bg-accent px-4 py-2.5 font-semibold text-background transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
        disabled={isSubmitting}
        type="submit"
      >
        {isSubmitting ? "Saving preferences…" : "Finish setup"}
      </button>
    </form>
  );
}
