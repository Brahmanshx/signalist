import { ArrowDownRight, ArrowRight, ArrowUpRight } from "lucide-react";
import Link from "next/link";

import { getMarketIndexReadings } from "@/lib/services/market-overview";

function formatCurrency(value: number | null): string {
  if (value === null) {
    return "—";
  }

  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 2,
  }).format(value);
}

function formatPercent(value: number | null): string {
  if (value === null) {
    return "Daily change unavailable";
  }

  return `${value > 0 ? "+" : ""}${value.toFixed(2)}%`;
}

export async function MarketPulse() {
  const { readings, error } = await getMarketIndexReadings();
  const availableChanges = readings
    .map(({ quote }) => quote?.percentChange)
    .filter((change): change is number => change !== null && change !== undefined);
  const upCount = availableChanges.filter((change) => change > 0).length;
  const downCount = availableChanges.filter((change) => change < 0).length;
  const marketCondition =
    availableChanges.length === 0
      ? "Market data unavailable"
      : upCount > 0 && downCount > 0
        ? "Markets are mixed"
        : upCount > 0
          ? "Markets are higher"
          : downCount > 0
            ? "Markets are lower"
            : "Markets are little changed";

  return (
    <section
      aria-labelledby="market-pulse-heading"
      className="rounded-2xl border border-border bg-surface p-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-positive">Today’s snapshot</p>
          <h2
            className="mt-1 text-xl font-semibold tracking-tight"
            id="market-pulse-heading"
          >
            {marketCondition}
          </h2>
        </div>
        <span className="rounded-full border border-border bg-background px-2.5 py-1 text-xs text-muted-foreground">
          Daily change
        </span>
      </div>

      <ul className="mt-5 divide-y divide-border">
        {readings.map(({ name, quote, quoteSymbol, proxyName }) => {
          const change = quote?.percentChange ?? null;
          const changeClass =
            change === null || change === 0
              ? "text-muted-foreground"
              : change > 0
                ? "text-positive"
                : "text-negative";
          const ChangeIcon =
            change === null || change === 0
              ? ArrowRight
              : change > 0
                ? ArrowUpRight
                : ArrowDownRight;

          return (
            <li
              className="flex items-center justify-between gap-4 py-4 first:pt-0 last:pb-0"
              key={quoteSymbol}
              title={`${name} daily move represented by ${proxyName}`}
            >
              <div>
                <p className="font-medium">{name}</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {quoteSymbol} ETF proxy
                </p>
              </div>
              <div className="text-right">
                <p className="font-mono text-sm">
                  {formatCurrency(quote?.currentPrice ?? null)}
                </p>
                <p className={`mt-1 flex items-center justify-end gap-1 text-xs ${changeClass}`}>
                  <ChangeIcon aria-hidden="true" className="size-3.5" />
                  {formatPercent(change)}
                </p>
              </div>
            </li>
          );
        })}
      </ul>

      {error && (
        <p
          className="mt-4 rounded-lg border border-border bg-background px-3 py-2 text-xs leading-relaxed text-muted-foreground"
          role="status"
        >
          {error}
        </p>
      )}

      <p className="mt-4 border-t border-border pt-3 text-xs leading-relaxed text-muted-foreground">
        Index charts are provided by TradingView. Daily moves use the
        corresponding listed ETF as a market proxy.
      </p>
      <Link
        className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-positive hover:underline"
        href="/sign-up"
      >
        Build your watchlist <span aria-hidden="true">→</span>
      </Link>
    </section>
  );
}
