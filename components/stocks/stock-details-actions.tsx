"use client";

import Link from "next/link";
import { useState } from "react";

import { addWatchlistEntryAction } from "@/app/actions/watchlist";

interface StockDetailsActionsProps {
  symbol: string;
  company: string;
  isInWatchlist: boolean;
}

export function StockDetailsActions({
  symbol,
  company,
  isInWatchlist,
}: StockDetailsActionsProps) {
  const [isAdded, setIsAdded] = useState(isInWatchlist);
  const [isPending, setIsPending] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [isError, setIsError] = useState(false);

  async function addToWatchlist() {
    if (isAdded || isPending) {
      return;
    }

    setIsPending(true);
    setMessage(null);

    try {
      const result = await addWatchlistEntryAction({ symbol, company });
      if (!result.success) {
        setIsError(true);
        setMessage(result.message);
        return;
      }

      setIsAdded(true);
      setIsError(false);
      setMessage(
        result.marketDataMessage ??
          `${symbol} was added to your watchlist.`,
      );
    } catch {
      setIsError(true);
      setMessage("The stock could not be added. Please try again.");
    } finally {
      setIsPending(false);
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      <button
        className="rounded-lg bg-accent px-4 py-2.5 text-sm font-semibold text-accent-foreground transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
        disabled={isAdded || isPending}
        onClick={() => void addToWatchlist()}
        type="button"
      >
        {isAdded ? "In watchlist" : isPending ? "Adding..." : "Add to watchlist"}
      </button>
      {isAdded && (
        <Link
          className="rounded-lg border border-border px-4 py-2.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-surface-raised hover:text-foreground"
          href="/watchlist"
        >
          View watchlist
        </Link>
      )}
      {message && (
        <p
          className={`basis-full text-sm ${isError ? "text-negative" : "text-muted-foreground"}`}
          role={isError ? "alert" : "status"}
        >
          {message}
        </p>
      )}
    </div>
  );
}
