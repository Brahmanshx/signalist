"use client";

import { useState, type FormEvent } from "react";

import { createPriceAlertAction } from "@/app/actions/alerts";
import type { AlertFrequency, AlertCondition, QueuedAlert } from "@/types/alert";

interface AlertCreateFormProps {
  initialSymbol?: string;
  onCreated?: (alert: QueuedAlert) => void;
}

export function AlertCreateForm({
  initialSymbol = "",
  onCreated,
}: AlertCreateFormProps) {
  const [symbol, setSymbol] = useState(initialSymbol);
  const [condition, setCondition] = useState<AlertCondition>("above");
  const [targetPrice, setTargetPrice] = useState("");
  const [frequency, setFrequency] = useState<AlertFrequency>("once");
  const [message, setMessage] = useState<string | null>(null);
  const [isError, setIsError] = useState(false);
  const [isPending, setIsPending] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isPending) {
      return;
    }

    setIsPending(true);
    setMessage(null);

    try {
      const result = await createPriceAlertAction({
        symbol,
        condition,
        targetPrice: Number(targetPrice),
        frequency,
      });
      if (!result.success || !result.alert) {
        setIsError(true);
        setMessage(result.success ? "The alert could not be created." : result.message);
        return;
      }

      const queuedAlert: QueuedAlert = {
        ...result.alert,
        active: true,
        lastTriggeredAt: null,
        createdAt: new Date().toISOString(),
        queued: true,
      };
      onCreated?.(queuedAlert);
      setIsError(false);
      setMessage("Alert queued. It will appear in your list after registration.");
      setTargetPrice("");
    } catch {
      setIsError(true);
      setMessage("The alert could not be created. Please try again.");
    } finally {
      setIsPending(false);
    }
  }

  return (
    <form
      className="space-y-4 rounded-xl border border-border bg-background p-4"
      onSubmit={(event) => void submit(event)}
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="space-y-1.5 text-sm">
          <span className="text-muted-foreground">Symbol</span>
          <input
            autoCapitalize="characters"
            autoComplete="off"
            className="w-full rounded-lg border border-border bg-surface px-3 py-2 font-mono uppercase outline-none focus:border-accent"
            maxLength={32}
            onChange={(event) => setSymbol(event.target.value)}
            placeholder="AAPL"
            required
            value={symbol}
          />
        </label>
        <label className="space-y-1.5 text-sm">
          <span className="text-muted-foreground">
            Target price (stock quote currency)
          </span>
          <input
            className="w-full rounded-lg border border-border bg-surface px-3 py-2 font-mono outline-none focus:border-accent"
            min="0.00000001"
            onChange={(event) => setTargetPrice(event.target.value)}
            placeholder="200.00"
            required
            step="any"
            type="number"
            value={targetPrice}
          />
        </label>
        <label className="space-y-1.5 text-sm">
          <span className="text-muted-foreground">Condition</span>
          <select
            className="w-full rounded-lg border border-border bg-surface px-3 py-2 outline-none focus:border-accent"
            onChange={(event) =>
              setCondition(event.target.value as AlertCondition)
            }
            value={condition}
          >
            <option value="above">Price rises above</option>
            <option value="below">Price falls below</option>
          </select>
        </label>
        <label className="space-y-1.5 text-sm">
          <span className="text-muted-foreground">Repeat</span>
          <select
            className="w-full rounded-lg border border-border bg-surface px-3 py-2 outline-none focus:border-accent"
            onChange={(event) =>
              setFrequency(event.target.value as AlertFrequency)
            }
            value={frequency}
          >
            <option value="once">Once</option>
            <option value="daily">Daily</option>
            <option value="always">Every hour while triggered</option>
          </select>
        </label>
      </div>
      <button
        className="rounded-lg bg-accent px-4 py-2.5 text-sm font-semibold text-accent-foreground transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
        disabled={isPending}
        type="submit"
      >
        {isPending ? "Creating alert..." : "Create price alert"}
      </button>
      {message && (
        <p
          className={`text-sm ${isError ? "text-negative" : "text-muted-foreground"}`}
          role={isError ? "alert" : "status"}
        >
          {message}
        </p>
      )}
    </form>
  );
}
