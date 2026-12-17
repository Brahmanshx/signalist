"use client";

import { useRef, useState } from "react";

import { publishAdminUpdateAction } from "@/app/actions/admin-updates";

export function AdminUpdateForm() {
  const formRef = useRef<HTMLFormElement>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [isError, setIsError] = useState(false);

  async function onSubmit(formData: FormData) {
    setIsSubmitting(true);
    setMessage(null);
    setIsError(false);

    try {
      const result = await publishAdminUpdateAction({
        title: formData.get("title"),
        body: formData.get("body"),
        confirmBroadcast: formData.has("confirmBroadcast"),
      });
      if (!result.success) {
        setIsError(true);
        setMessage(result.message);
        return;
      }

      setMessage("Update queued for users who opted in to admin announcements.");
      formRef.current?.reset();
    } catch (error) {
      setIsError(true);
      setMessage(
        error instanceof Error
          ? error.message
          : "The update could not be queued. Please try again.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form
      action={onSubmit}
      className="space-y-5 rounded-2xl border border-border bg-surface p-5 sm:p-6"
      ref={formRef}
    >
      <div>
        <label className="mb-2 block text-sm font-medium" htmlFor="title">
          Email subject
        </label>
        <input
          className="w-full rounded-lg border border-border bg-background px-3 py-2.5 text-sm outline-none focus-visible:ring-2 focus-visible:ring-accent"
          id="title"
          maxLength={140}
          name="title"
          required
        />
      </div>
      <div>
        <label className="mb-2 block text-sm font-medium" htmlFor="body">
          Update message
        </label>
        <textarea
          className="min-h-48 w-full resize-y rounded-lg border border-border bg-background px-3 py-2.5 text-sm leading-relaxed outline-none focus-visible:ring-2 focus-visible:ring-accent"
          id="body"
          maxLength={5_000}
          name="body"
          placeholder="Write the announcement for opted-in users..."
          required
        />
        <p className="mt-2 text-xs text-muted-foreground">
          Plain text. Email recipients can manage this preference in settings.
        </p>
      </div>
      <label className="flex items-start gap-3 rounded-lg border border-border bg-background p-3 text-sm">
        <input
          className="mt-0.5 accent-accent"
          name="confirmBroadcast"
          required
          type="checkbox"
        />
        <span>
          I have reviewed this message and confirm it should be emailed to all
          subscribed users.
        </span>
      </label>
      {message && (
        <p
          className={`rounded-lg border p-3 text-sm ${
            isError
              ? "border-negative/40 bg-negative/10 text-negative"
              : "border-positive/30 bg-positive/10 text-positive"
          }`}
          role={isError ? "alert" : "status"}
        >
          {message}
        </p>
      )}
      <button
        className="rounded-lg bg-accent px-4 py-2.5 text-sm font-semibold text-background transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
        disabled={isSubmitting}
        type="submit"
      >
        {isSubmitting ? "Queueing update…" : "Send update"}
      </button>
    </form>
  );
}
