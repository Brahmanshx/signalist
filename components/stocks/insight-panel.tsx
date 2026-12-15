"use client";

import { useState } from "react";

import { explainStockAction } from "@/app/actions/ai";

interface Insight {
  summary: string;
  risks: string[];
  catalysts: string[];
}

export function InsightPanel({ symbol }: { symbol: string }) {
  const [insight, setInsight] = useState<Insight | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [isPending, setIsPending] = useState(false);

  async function explain() {
    if (isPending) {
      return;
    }

    setIsPending(true);
    setMessage(null);
    try {
      const result = await explainStockAction(symbol);
      if (!result.success) {
        setMessage(result.message);
        return;
      }
      setInsight(result.insight);
    } catch {
      setMessage("The explanation could not be generated. Please try again.");
    } finally {
      setIsPending(false);
    }
  }

  return (
    <section
      aria-labelledby="insight-heading"
      className="space-y-4 rounded-2xl border border-border bg-surface p-5"
    >
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <p className="text-sm font-medium text-accent">AI-assisted overview</p>
          <h2 className="mt-1 text-xl font-semibold" id="insight-heading">
            Explain {symbol}
          </h2>
        </div>
        <button
          className="self-start rounded-lg bg-accent px-4 py-2.5 text-sm font-semibold text-accent-foreground transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60 sm:self-auto"
          disabled={isPending}
          onClick={() => void explain()}
          type="button"
        >
          {isPending
            ? "Analyzing available data..."
            : insight
              ? "Refresh explanation"
              : "Explain this stock"}
        </button>
      </div>

      {message && (
        <p className="text-sm text-negative" role="alert">
          {message}
        </p>
      )}

      {insight && (
        <div className="space-y-5">
          <p className="leading-relaxed text-muted-foreground">
            {insight.summary}
          </p>
          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <h3 className="text-sm font-semibold">Risks to consider</h3>
              <ul className="mt-2 list-inside list-disc space-y-2 text-sm text-muted-foreground">
                {insight.risks.map((risk, index) => (
                  <li key={`${index}-${risk}`}>{risk}</li>
                ))}
              </ul>
            </div>
            <div>
              <h3 className="text-sm font-semibold">Potential catalysts</h3>
              <ul className="mt-2 list-inside list-disc space-y-2 text-sm text-muted-foreground">
                {insight.catalysts.map((catalyst, index) => (
                  <li key={`${index}-${catalyst}`}>{catalyst}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}

      <p className="border-t border-border pt-3 text-xs leading-relaxed text-muted-foreground">
        AI-generated information may be incomplete or inaccurate. This is
        educational content only and is not financial advice or a recommendation
        to buy or sell any security.
      </p>
    </section>
  );
}
