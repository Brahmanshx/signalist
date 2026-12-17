"use client";

import type { UseFormRegisterReturn } from "react-hook-form";

import {
  INVESTMENT_GOALS,
  INVESTMENT_GOAL_LABELS,
  PREFERRED_INDUSTRIES,
  PREFERRED_INDUSTRY_LABELS,
} from "@/lib/validators/auth";

type OnboardingFieldsProps = {
  registrations: {
    country: UseFormRegisterReturn;
    investmentGoals: UseFormRegisterReturn;
    riskTolerance: UseFormRegisterReturn;
    preferredIndustry: UseFormRegisterReturn;
    adminUpdates: UseFormRegisterReturn;
  };
  errors: {
    country?: string;
    investmentGoals?: string;
    riskTolerance?: string;
    preferredIndustry?: string;
  };
};

function FieldError({ message }: { message: unknown }) {
  if (typeof message !== "string") {
    return null;
  }

  return (
    <p className="mt-1 text-sm text-negative" role="alert">
      {message}
    </p>
  );
}

export function OnboardingFields({
  registrations,
  errors,
}: OnboardingFieldsProps) {
  return (
    <div className="space-y-5">
      <div>
        <label className="mb-2 block text-sm font-medium" htmlFor="country">
          Country
        </label>
        <input
          autoComplete="country-name"
          className="w-full rounded-lg border border-border bg-background px-3 py-2.5 text-foreground outline-none focus-visible:ring-2 focus-visible:ring-accent"
          id="country"
          placeholder="e.g. United States"
          {...registrations.country}
          aria-invalid={Boolean(errors.country)}
        />
        <FieldError message={errors.country} />
      </div>

      <fieldset>
        <legend className="mb-2 text-sm font-medium">Investment goals</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          {INVESTMENT_GOALS.map((goal) => (
            <label
              className="flex items-center gap-2 rounded-lg border border-border bg-surface px-3 py-2.5 text-sm"
              key={goal}
            >
              <input
                className="accent-accent"
                type="checkbox"
                value={goal}
                {...registrations.investmentGoals}
              />
              {INVESTMENT_GOAL_LABELS[goal]}
            </label>
          ))}
        </div>
        <FieldError message={errors.investmentGoals} />
      </fieldset>

      <div>
        <label
          className="mb-2 block text-sm font-medium"
          htmlFor="riskTolerance"
        >
          Risk tolerance
        </label>
        <select
          className="w-full rounded-lg border border-border bg-background px-3 py-2.5 text-foreground outline-none focus-visible:ring-2 focus-visible:ring-accent"
          id="riskTolerance"
          {...registrations.riskTolerance}
          aria-invalid={Boolean(errors.riskTolerance)}
        >
          <option value="" disabled>
            Choose your risk tolerance
          </option>
          <option value="low">Low — prioritize stability</option>
          <option value="moderate">Moderate — balance risk and return</option>
          <option value="high">High — accept greater volatility</option>
        </select>
        <FieldError message={errors.riskTolerance} />
      </div>

      <div>
        <label
          className="mb-2 block text-sm font-medium"
          htmlFor="preferredIndustry"
        >
          Preferred industry
        </label>
        <select
          className="w-full rounded-lg border border-border bg-background px-3 py-2.5 text-foreground outline-none focus-visible:ring-2 focus-visible:ring-accent"
          id="preferredIndustry"
          {...registrations.preferredIndustry}
          aria-invalid={Boolean(errors.preferredIndustry)}
        >
          <option value="" disabled>
            Choose an industry
          </option>
          {PREFERRED_INDUSTRIES.map((industry) => (
            <option key={industry} value={industry}>
              {PREFERRED_INDUSTRY_LABELS[industry]}
            </option>
          ))}
        </select>
        <FieldError message={errors.preferredIndustry} />
      </div>

      <label className="flex items-start gap-3 rounded-lg border border-border bg-background p-3 text-sm">
        <input
          className="mt-0.5 accent-positive"
          type="checkbox"
          {...registrations.adminUpdates}
        />
        <span>
          <span className="block font-medium">
            Email me occasional product updates
          </span>
          <span className="mt-1 block text-xs leading-relaxed text-muted-foreground">
            Optional announcements from the Signalist team. You can change this
            preference in settings at any time.
          </span>
        </span>
      </label>
    </div>
  );
}
