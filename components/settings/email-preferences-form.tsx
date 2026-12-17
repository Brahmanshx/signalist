"use client";

import { useState } from "react";

import { updateAdminUpdatePreferenceAction } from "@/app/actions/email-preferences";

export function EmailPreferencesForm({
  initialAdminUpdates,
}: {
  initialAdminUpdates: boolean;
}) {
  const [enabled, setEnabled] = useState(initialAdminUpdates);
  const [message, setMessage] = useState<string | null>(null);
  const [isError, setIsError] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  async function updatePreference(nextValue: boolean) {
    const previousValue = enabled;
    setEnabled(nextValue);
    setIsSaving(true);
    setMessage(null);
    setIsError(false);

    try {
      const result = await updateAdminUpdatePreferenceAction({
        enabled: nextValue,
      });
      if (!result.success) {
        setEnabled(previousValue);
        setIsError(true);
        setMessage(result.message);
        return;
      }

      setMessage(
        nextValue
          ? "You’re subscribed to occasional product updates."
          : "You’re unsubscribed from product updates.",
      );
    } catch (error) {
      setEnabled(previousValue);
      setIsError(true);
      setMessage(
        error instanceof Error
          ? error.message
          : "Your preference could not be saved.",
      );
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div className="rounded-2xl border border-border bg-surface p-5 sm:p-6">
      <label className="flex items-start gap-3">
        <input
          checked={enabled}
          className="mt-1 accent-positive"
          disabled={isSaving}
          onChange={(event) => void updatePreference(event.target.checked)}
          type="checkbox"
        />
        <span>
          <span className="block font-medium">Product updates by email</span>
          <span className="mt-1 block text-sm leading-relaxed text-muted-foreground">
            Receive occasional product news and announcements from the
            Signalist team. You can unsubscribe at any time.
          </span>
        </span>
      </label>
      {message && (
        <p
          className={`mt-4 text-sm ${isError ? "text-negative" : "text-positive"}`}
          role={isError ? "alert" : "status"}
        >
          {message}
        </p>
      )}
    </div>
  );
}
