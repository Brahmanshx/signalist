"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import {
  addWatchlistEntryAction,
  removeWatchlistEntryAction,
} from "@/app/actions/watchlist";
import { searchStockSymbolsAction } from "@/app/actions/stocks";
import type { StockSearchResult } from "@/types/stock";
import type { WatchlistItem } from "@/types/watchlist";

type SearchState =
  | { query: string; status: "loading" }
  | { query: string; status: "success"; results: StockSearchResult[] }
  | { query: string; status: "error"; message: string };

interface WatchlistManagerProps {
  initialItems: WatchlistItem[];
  marketDataMessage: string | null;
}

function formatCurrency(value: number, currency: string | null): string {
  const currencyCode =
    currency && /^[A-Z]{3}$/.test(currency) ? currency : "USD";
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: currencyCode,
    maximumFractionDigits: 2,
  }).format(value);
}

function formatMarketCapitalization(
  value: number | null,
  currency: string | null,
): string {
  if (value === null) {
    return "—";
  }

  const currencyCode =
    currency && /^[A-Z]{3}$/.test(currency) ? currency : "USD";
  const formatted = new Intl.NumberFormat("en-US", {
    notation: "compact",
    maximumFractionDigits: 2,
  }).format(value * 1_000_000);
  return `${formatted} ${currencyCode}`;
}

export function WatchlistManager({
  initialItems,
  marketDataMessage,
}: WatchlistManagerProps) {
  const [items, setItems] = useState(initialItems);
  const [query, setQuery] = useState("");
  const [searchState, setSearchState] = useState<SearchState>({
    query: "",
    status: "success",
    results: [],
  });
  const [pendingSymbols, setPendingSymbols] = useState<Set<string>>(new Set());
  const [message, setMessage] = useState<string | null>(null);
  const [isMessageError, setIsMessageError] = useState(false);
  const normalizedQuery = query.trim();
  const currentSearch =
    searchState.query === normalizedQuery ? searchState : undefined;
  const results =
    currentSearch?.status === "success" ? currentSearch.results : [];
  const isSearching =
    normalizedQuery.length >= 2 &&
    (!currentSearch || currentSearch.status === "loading");
  const searchError =
    currentSearch?.status === "error" ? currentSearch.message : null;

  useEffect(() => {
    if (normalizedQuery.length < 2) {
      return;
    }

    let isCurrentRequest = true;
    const timeoutId = window.setTimeout(() => {
      setSearchState({ query: normalizedQuery, status: "loading" });
      void searchStockSymbolsAction({ query: normalizedQuery })
        .then((result) => {
          if (!isCurrentRequest) {
            return;
          }

          if (result.success) {
            setSearchState({
              query: normalizedQuery,
              status: "success",
              results: result.results.slice(0, 8),
            });
          } else {
            setSearchState({
              query: normalizedQuery,
              status: "error",
              message: result.message,
            });
          }
        })
        .catch(() => {
          if (isCurrentRequest) {
            setSearchState({
              query: normalizedQuery,
              status: "error",
              message: "Stock search could not be completed. Please try again.",
            });
          }
        });
    }, 250);

    return () => {
      isCurrentRequest = false;
      window.clearTimeout(timeoutId);
    };
  }, [normalizedQuery]);

  function setSymbolPending(symbol: string, pending: boolean) {
    setPendingSymbols((current) => {
      const next = new Set(current);
      if (pending) {
        next.add(symbol);
      } else {
        next.delete(symbol);
      }
      return next;
    });
  }

  function showMessage(text: string, isError = false) {
    setMessage(text);
    setIsMessageError(isError);
  }

  async function addStock(result: StockSearchResult) {
    const symbol = result.symbol.toUpperCase();
    if (
      pendingSymbols.has(symbol) ||
      items.some((item) => item.symbol === symbol)
    ) {
      return;
    }

    const optimisticItem: WatchlistItem = {
      symbol,
      company: result.description,
      addedAt: new Date().toISOString(),
      currentPrice: null,
      change: null,
      percentChange: null,
      marketCapitalization: null,
      currency: null,
      hasActiveAlert: false,
    };

    setItems((current) => [optimisticItem, ...current]);
    setSymbolPending(symbol, true);
    setMessage(null);

    try {
      const response = await addWatchlistEntryAction({
        symbol,
        company: result.description,
      });

      if (!response.success) {
        setItems((current) =>
          current.filter((item) => item.symbol !== symbol),
        );
        showMessage(response.message, true);
        return;
      }

      setItems((current) =>
        current.map((item) => (item.symbol === symbol ? response.item : item)),
      );
      showMessage(
        response.marketDataMessage && !marketDataMessage
          ? response.marketDataMessage
          : `${symbol} added to your watchlist.`,
        Boolean(response.marketDataMessage && !marketDataMessage),
      );
    } catch {
      setItems((current) => current.filter((item) => item.symbol !== symbol));
      showMessage("The stock could not be added. Please try again.", true);
    } finally {
      setSymbolPending(symbol, false);
    }
  }

  async function removeStock(item: WatchlistItem) {
    const symbol = item.symbol;
    const previousIndex = items.findIndex(
      (currentItem) => currentItem.symbol === symbol,
    );
    if (previousIndex < 0 || pendingSymbols.has(symbol)) {
      return;
    }

    setItems((current) =>
      current.filter((currentItem) => currentItem.symbol !== symbol),
    );
    setSymbolPending(symbol, true);
    setMessage(null);

    function restoreItem() {
      setItems((current) => {
        if (current.some((currentItem) => currentItem.symbol === symbol)) {
          return current;
        }
        const restored = [...current];
        restored.splice(Math.min(previousIndex, restored.length), 0, item);
        return restored;
      });
    }

    try {
      const response = await removeWatchlistEntryAction({ symbol });
      if (!response.success) {
        restoreItem();
        showMessage(response.message, true);
        return;
      }

      showMessage(`${symbol} removed from your watchlist.`);
    } catch {
      restoreItem();
      showMessage("The stock could not be removed. Please try again.", true);
    } finally {
      setSymbolPending(symbol, false);
    }
  }

  return (
    <div className="space-y-6">
      <section
        aria-labelledby="add-stock-heading"
        className="rounded-2xl border border-border bg-surface p-5"
      >
        <div className="flex flex-col gap-1">
          <h2 className="font-semibold" id="add-stock-heading">
            Add a stock
          </h2>
          <p className="text-sm text-muted-foreground">
            Search by company name or ticker symbol.
          </p>
        </div>
        <label className="mt-4 block">
          <span className="sr-only">Search stocks to add</span>
          <input
            autoComplete="off"
            className="h-11 w-full rounded-lg border border-border bg-background px-3 text-sm text-foreground outline-none placeholder:text-muted-foreground focus:border-accent"
            onChange={(event) => {
              setQuery(event.target.value);
              setMessage(null);
            }}
            placeholder="Search stocks..."
            type="search"
            value={query}
          />
        </label>

        <div aria-live="polite" className="mt-3">
          {normalizedQuery.length < 2 ? (
            <p className="text-sm text-muted-foreground">
              Enter at least two characters to begin.
            </p>
          ) : isSearching ? (
            <p className="text-sm text-muted-foreground" role="status">
              Searching market symbols...
            </p>
          ) : searchError ? (
            <p className="text-sm text-negative" role="alert">
              {searchError}
            </p>
          ) : results.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No matching stocks found.
            </p>
          ) : (
            <ul className="divide-y divide-border rounded-lg border border-border">
              {results.map((result) => {
                const symbol = result.symbol.toUpperCase();
                const alreadyAdded = items.some(
                  (item) => item.symbol === symbol,
                );
                const isPending = pendingSymbols.has(symbol);

                return (
                  <li
                    className="flex items-center justify-between gap-4 px-3 py-3"
                    key={`${result.symbol}-${result.type}`}
                  >
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-medium">
                        {result.description}
                      </span>
                      <span className="mt-1 block text-xs text-muted-foreground">
                        {result.displaySymbol} · {result.type}
                      </span>
                    </span>
                    <button
                      aria-label={
                        alreadyAdded
                          ? `${symbol} is already in your watchlist`
                          : `Add ${symbol} to watchlist`
                      }
                      className="shrink-0 rounded-lg border border-border px-3 py-2 text-sm font-medium transition-colors hover:bg-surface-raised disabled:cursor-not-allowed disabled:opacity-60"
                      disabled={alreadyAdded || isPending}
                      onClick={() => void addStock(result)}
                      type="button"
                    >
                      {alreadyAdded
                        ? "Added"
                        : isPending
                          ? "Adding..."
                          : "Add"}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </section>

      {marketDataMessage && (
        <p
          className="rounded-lg border border-border bg-surface px-4 py-3 text-sm text-muted-foreground"
          role="status"
        >
          {marketDataMessage}
        </p>
      )}

      {message && (
        <p
          className={`text-sm ${isMessageError ? "text-negative" : "text-positive"}`}
          role={isMessageError ? "alert" : "status"}
        >
          {message}
        </p>
      )}

      <section
        aria-labelledby="watchlist-table-heading"
        className="overflow-hidden rounded-2xl border border-border bg-surface"
      >
        <div className="flex items-center justify-between gap-4 border-b border-border px-5 py-4">
          <div>
            <h2 className="font-semibold" id="watchlist-table-heading">
              Your watchlist
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {items.length} {items.length === 1 ? "stock" : "stocks"}
            </p>
          </div>
        </div>

        {items.length === 0 ? (
          <div className="px-5 py-14 text-center">
            <p className="font-medium">Your watchlist is empty</p>
            <p className="mt-2 text-sm text-muted-foreground">
              Search for a company or ticker above to add your first stock.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] text-left text-sm">
              <thead className="text-xs uppercase tracking-wide text-muted-foreground">
                <tr className="border-b border-border">
                  <th className="px-5 py-3 font-medium" scope="col">
                    Company
                  </th>
                  <th className="px-5 py-3 font-medium" scope="col">
                    Price
                  </th>
                  <th className="px-5 py-3 font-medium" scope="col">
                    Daily change
                  </th>
                  <th className="px-5 py-3 font-medium" scope="col">
                    Market cap
                  </th>
                  <th className="px-5 py-3 font-medium" scope="col">
                    Alerts
                  </th>
                  <th className="px-5 py-3 text-right font-medium" scope="col">
                    Action
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {items.map((item) => {
                  const isPending = pendingSymbols.has(item.symbol);
                  const isPositive = (item.change ?? 0) >= 0;
                  const changeColor = isPositive
                    ? "text-positive"
                    : "text-negative";

                  return (
                    <tr key={item.symbol}>
                      <th className="px-5 py-4 font-normal" scope="row">
                        <Link
                          className="font-medium text-foreground hover:text-accent"
                          href={`/stocks/${encodeURIComponent(item.symbol)}`}
                        >
                          {item.company}
                        </Link>
                        <span className="mt-1 block font-mono text-xs text-muted-foreground">
                          {item.symbol}
                        </span>
                      </th>
                      <td className="whitespace-nowrap px-5 py-4 font-mono">
                        {item.currentPrice === null
                          ? "—"
                          : formatCurrency(item.currentPrice, item.currency)}
                      </td>
                      <td className={`whitespace-nowrap px-5 py-4 ${changeColor}`}>
                        {item.percentChange === null ? (
                          "—"
                        ) : (
                          <span>
                            {item.percentChange > 0 ? "+" : ""}
                            {item.percentChange.toFixed(2)}%
                            {item.change !== null && (
                              <span className="ml-2 text-xs">
                                ({item.change > 0 ? "+" : ""}
                                {formatCurrency(item.change, item.currency)})
                              </span>
                            )}
                          </span>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-5 py-4 text-muted-foreground">
                        {formatMarketCapitalization(
                          item.marketCapitalization,
                          item.currency,
                        )}
                      </td>
                      <td className="px-5 py-4">
                        <span
                          className={
                            item.hasActiveAlert
                              ? "text-positive"
                              : "text-muted-foreground"
                          }
                        >
                          {item.hasActiveAlert ? "Active" : "None"}
                        </span>
                      </td>
                      <td className="px-5 py-4 text-right">
                        <button
                          aria-label={`Remove ${item.symbol} from watchlist`}
                          className="rounded-md px-2 py-1 text-muted-foreground transition-colors hover:bg-surface-raised hover:text-negative disabled:cursor-not-allowed disabled:opacity-50"
                          disabled={isPending}
                          onClick={() => void removeStock(item)}
                          type="button"
                        >
                          {isPending ? "Saving..." : "Remove"}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
