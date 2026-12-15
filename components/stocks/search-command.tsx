"use client";

import { ArrowDown, ArrowUp, Search, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { searchStockSymbolsAction } from "@/app/actions/stocks";
import type { StockSearchResult } from "@/types/stock";

export function SearchCommand() {
  const router = useRouter();
  const dialogRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [searchState, setSearchState] = useState<
    | { query: string; status: "loading" }
    | { query: string; status: "success"; results: StockSearchResult[] }
    | { query: string; status: "error"; message: string }
  >({ query: "", status: "success", results: [] });
  const [selectedIndex, setSelectedIndex] = useState(0);
  const normalizedQuery = query.trim();
  const currentSearch =
    searchState.query === normalizedQuery ? searchState : undefined;
  const results =
    currentSearch?.status === "success" ? currentSearch.results : [];
  const isSearching =
    normalizedQuery.length >= 2 &&
    (!currentSearch || currentSearch.status === "loading");
  const errorMessage =
    currentSearch?.status === "error" ? currentSearch.message : null;

  useEffect(() => {
    function handleGlobalKeyDown(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setIsOpen(true);
      } else if (event.key === "Escape" && dialogRef.current) {
        closeDialog();
      }
    }

    window.addEventListener("keydown", handleGlobalKeyDown);
    return () => window.removeEventListener("keydown", handleGlobalKeyDown);
  }, []);

  useEffect(() => {
    if (isOpen) {
      inputRef.current?.focus();
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen || normalizedQuery.length < 2) {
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
              results: result.results.slice(0, 10),
            });
            setSelectedIndex(0);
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
  }, [isOpen, normalizedQuery]);

  function closeDialog() {
    setIsOpen(false);
    setQuery("");
    triggerRef.current?.focus();
  }

  function selectResult(result: StockSearchResult) {
    closeDialog();
    router.push(`/stocks/${encodeURIComponent(result.symbol)}`);
  }

  function handleDialogKeyDown(event: React.KeyboardEvent<HTMLDivElement>) {
    if (event.key === "ArrowDown" && results.length > 0) {
      event.preventDefault();
      setSelectedIndex((index) => (index + 1) % results.length);
    } else if (event.key === "ArrowUp" && results.length > 0) {
      event.preventDefault();
      setSelectedIndex(
        (index) => (index - 1 + results.length) % results.length,
      );
    } else if (event.key === "Enter" && results[selectedIndex]) {
      event.preventDefault();
      selectResult(results[selectedIndex]);
    } else if (event.key === "Tab") {
      const focusableElements =
        dialogRef.current?.querySelectorAll<HTMLElement>(
          'button:not([disabled]), input:not([disabled])',
        );
      if (!focusableElements?.length) {
        return;
      }

      const first = focusableElements[0];
      const last = focusableElements[focusableElements.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
  }

  return (
    <>
      <button
        aria-expanded={isOpen}
        aria-haspopup="dialog"
        aria-label="Search stocks"
        className="flex items-center gap-2 rounded-lg border border-border bg-background px-3 py-2 text-sm text-muted-foreground transition-colors hover:bg-surface-raised"
        onClick={() => setIsOpen(true)}
        ref={triggerRef}
        type="button"
      >
        <Search aria-hidden="true" className="size-4" />
        <span className="hidden sm:inline">Search stocks</span>
        <kbd className="hidden rounded border border-border px-1.5 py-0.5 text-xs sm:inline">
          Ctrl K
        </kbd>
      </button>

      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center bg-black/70 px-4 pt-[12vh] backdrop-blur-sm"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              closeDialog();
            }
          }}
          role="presentation"
        >
          <div
            aria-labelledby="stock-search-title"
            aria-modal="true"
            className="w-full max-w-xl overflow-hidden rounded-2xl border border-border bg-surface shadow-2xl shadow-black/50"
            onKeyDown={handleDialogKeyDown}
            ref={dialogRef}
            role="dialog"
          >
            <h2 className="sr-only" id="stock-search-title">
              Search stocks
            </h2>
            <div className="flex items-center gap-3 border-b border-border px-4">
              <Search
                aria-hidden="true"
                className="size-5 shrink-0 text-muted-foreground"
              />
              <input
                aria-activedescendant={
                  results[selectedIndex]
                    ? `stock-search-option-${selectedIndex}`
                    : undefined
                }
                aria-autocomplete="list"
                aria-busy={isSearching}
                aria-controls={
                  results.length > 0 ? "stock-search-results" : undefined
                }
                aria-expanded={results.length > 0}
                autoComplete="off"
                className="h-14 min-w-0 flex-1 bg-transparent text-base text-foreground outline-none placeholder:text-muted-foreground"
                id="stock-search-input"
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search by company or symbol..."
                ref={inputRef}
                role="combobox"
                value={query}
              />
              <button
                aria-label="Close stock search"
                className="rounded-md p-2 text-muted-foreground hover:bg-surface-raised hover:text-foreground"
                onClick={closeDialog}
                type="button"
              >
                <X aria-hidden="true" className="size-4" />
              </button>
            </div>

            <div className="max-h-[min(60vh,28rem)] overflow-y-auto p-2">
              {normalizedQuery.length < 2 ? (
                <p className="px-3 py-8 text-center text-sm text-muted-foreground">
                  Type at least two characters to search.
                </p>
              ) : isSearching ? (
                <p className="px-3 py-8 text-center text-sm text-muted-foreground" role="status">
                  Searching market symbols…
                </p>
              ) : errorMessage ? (
                <p className="px-3 py-8 text-center text-sm text-negative" role="alert">
                  {errorMessage}
                </p>
              ) : results.length === 0 ? (
                <p className="px-3 py-8 text-center text-sm text-muted-foreground">
                  No matching stocks found.
                </p>
              ) : (
                <div
                  aria-label="Stock search results"
                  className="space-y-1"
                  id="stock-search-results"
                  role="listbox"
                >
                  {results.map((result, index) => (
                    <button
                      aria-selected={selectedIndex === index}
                      className={`flex w-full items-center justify-between gap-4 rounded-lg px-3 py-3 text-left transition-colors ${
                        selectedIndex === index
                          ? "bg-surface-raised"
                          : "hover:bg-surface-raised/70"
                      }`}
                      id={`stock-search-option-${index}`}
                      key={`${result.symbol}-${result.type}`}
                      onClick={() => selectResult(result)}
                      onMouseEnter={() => setSelectedIndex(index)}
                      role="option"
                      type="button"
                    >
                      <span className="min-w-0">
                        <span className="block truncate font-medium text-foreground">
                          {result.description}
                        </span>
                        <span className="mt-1 block truncate text-xs text-muted-foreground">
                          {result.type}
                        </span>
                      </span>
                      <span className="flex shrink-0 items-center gap-2">
                        <span className="font-mono text-sm text-accent">
                          {result.displaySymbol}
                        </span>
                        {selectedIndex === index && (
                          <span className="hidden items-center gap-1 text-muted-foreground sm:flex">
                            <ArrowUp aria-hidden="true" className="size-3" />
                            <ArrowDown aria-hidden="true" className="size-3" />
                            <span className="sr-only">
                              Use arrow keys to select
                            </span>
                          </span>
                        )}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="border-t border-border px-4 py-2 text-xs text-muted-foreground">
              Search results provided by Finnhub
            </div>
          </div>
        </div>
      )}
    </>
  );
}
