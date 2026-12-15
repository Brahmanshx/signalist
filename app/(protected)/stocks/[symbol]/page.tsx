import Link from "next/link";
import { notFound, redirect } from "next/navigation";

import { StockDetailsActions } from "@/components/stocks/stock-details-actions";
import { InsightPanel } from "@/components/stocks/insight-panel";
import { TradingViewChart } from "@/components/stocks/trading-view-chart";
import { AlertCreateForm } from "@/components/alerts/alert-create-form";
import { requireSession } from "@/lib/auth-session";
import { getStockDetails } from "@/lib/services/stock-details";
import { hasUserProfile } from "@/lib/services/user-profile";
import { isStockInWatchlist } from "@/lib/services/watchlist";
import { stockSymbolSchema } from "@/lib/validators/stocks";

function formatCurrency(value: number | null, currency: string | undefined) {
  if (value === null) {
    return "—";
  }

  const currencyCode =
    currency && /^[A-Z]{3}$/.test(currency) ? currency : "USD";
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: currencyCode,
    maximumFractionDigits: 2,
  }).format(value);
}

function formatCompact(value: number | undefined, multiplier = 1) {
  if (value === undefined) {
    return "—";
  }

  return new Intl.NumberFormat("en-US", {
    notation: "compact",
    maximumFractionDigits: 2,
  }).format(value * multiplier);
}

function formatNewsDate(timestamp: number) {
  return new Intl.DateTimeFormat("en-US", {
    dateStyle: "medium",
    timeZone: "UTC",
  }).format(new Date(timestamp * 1_000));
}

function safeHttpUrl(value: string | undefined): string | null {
  if (!value) {
    return null;
  }

  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:"
      ? url.toString()
      : null;
  } catch {
    return null;
  }
}

export default async function StockDetailsPage({
  params,
}: {
  params: Promise<{ symbol: string }>;
}) {
  const { symbol: rawSymbol } = await params;
  const parsedSymbol = stockSymbolSchema.safeParse(rawSymbol);
  if (!parsedSymbol.success) {
    notFound();
  }

  const symbol = parsedSymbol.data.toUpperCase();
  const session = await requireSession();
  if (!(await hasUserProfile(session.user.id))) {
    redirect("/onboarding");
  }

  const [details, isInWatchlist] = await Promise.all([
    getStockDetails(symbol),
    isStockInWatchlist(session.user.id, symbol),
  ]);
  const company = details.profile?.name ?? symbol;
  const website = safeHttpUrl(details.profile?.weburl);
  const marketCapitalization =
    details.profile?.marketCapitalization === undefined
      ? "—"
      : `${formatCompact(details.profile.marketCapitalization, 1_000_000)} ${
          details.profile.currency ?? "USD"
        }`;
  const sharesOutstanding = formatCompact(
    details.profile?.shareOutstanding,
    1_000_000,
  );
  const change = details.quote?.change ?? null;
  const percentChange = details.quote?.percentChange ?? null;
  const changeClass =
    change === null || change === 0
      ? "text-muted-foreground"
      : change > 0
        ? "text-positive"
        : "text-negative";
  const latestNews = [...details.news]
    .sort((left, right) => right.datetime - left.datetime)
    .slice(0, 8);

  return (
    <article className="space-y-8">
      <header className="space-y-5">
        <Link
          className="inline-flex items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-foreground"
          href="/watchlist"
        >
          <span aria-hidden="true">←</span> Back to watchlist
        </Link>
        <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
          <div>
            <p className="font-mono text-sm font-medium text-accent">{symbol}</p>
            <h1 className="mt-1 text-3xl font-semibold tracking-tight sm:text-4xl">
              {company}
            </h1>
            <p className="mt-2 text-sm text-muted-foreground">
              {[details.profile?.finnhubIndustry, details.profile?.exchange]
                .filter(Boolean)
                .join(" · ") || "Company and market overview"}
            </p>
          </div>
          <StockDetailsActions
            company={company}
            isInWatchlist={isInWatchlist}
            symbol={symbol}
          />
        </div>

        <div className="flex flex-wrap items-baseline gap-x-4 gap-y-2">
          <p className="font-mono text-3xl font-semibold tracking-tight">
            {formatCurrency(
              details.quote?.currentPrice ?? null,
              details.profile?.currency,
            )}
          </p>
          <p className={`font-mono text-sm font-medium ${changeClass}`}>
            {change === null || percentChange === null
              ? "Daily change unavailable"
              : `${change > 0 ? "+" : ""}${formatCurrency(
                  change,
                  details.profile?.currency,
                )} (${percentChange > 0 ? "+" : ""}${percentChange.toFixed(2)}%)`}
          </p>
          {details.quote?.timestamp && (
            <p className="text-xs text-muted-foreground">
              Quote time{" "}
              {new Intl.DateTimeFormat("en-US", {
                dateStyle: "medium",
                timeStyle: "short",
                timeZone: "UTC",
              }).format(new Date(details.quote.timestamp * 1_000))} UTC
            </p>
          )}
        </div>
      </header>

      {details.marketDataMessage && (
        <p
          className="rounded-lg border border-border bg-surface px-4 py-3 text-sm text-muted-foreground"
          role="status"
        >
          {details.marketDataMessage}
        </p>
      )}

      <TradingViewChart symbol={symbol} />

      <section aria-labelledby="create-stock-alert-heading" className="space-y-3">
        <div>
          <p className="text-sm font-medium text-accent">Price notifications</p>
          <h2 className="mt-1 text-xl font-semibold" id="create-stock-alert-heading">
            Set a price alert
          </h2>
        </div>
        <AlertCreateForm initialSymbol={symbol} key={symbol} />
      </section>

      <InsightPanel symbol={symbol} />

      <div className="grid gap-6 lg:grid-cols-2">
        <section
          aria-labelledby="stock-statistics-heading"
          className="rounded-2xl border border-border bg-surface p-5"
        >
          <h2 className="font-semibold" id="stock-statistics-heading">
            Key statistics
          </h2>
          <dl className="mt-4 grid grid-cols-2 gap-4">
            <div className="rounded-lg bg-background p-3">
              <dt className="text-xs text-muted-foreground">
                Market capitalization
              </dt>
              <dd className="mt-2 font-mono text-sm font-medium">
                {marketCapitalization}
              </dd>
            </div>
            <div className="rounded-lg bg-background p-3">
              <dt className="text-xs text-muted-foreground">
                Shares outstanding
              </dt>
              <dd className="mt-2 font-mono text-sm font-medium">
                {sharesOutstanding}
                {sharesOutstanding !== "—" ? " shares" : ""}
              </dd>
            </div>
            <div className="rounded-lg bg-background p-3">
              <dt className="text-xs text-muted-foreground">Day high</dt>
              <dd className="mt-2 font-mono text-sm font-medium">
                {formatCurrency(
                  details.quote?.high ?? null,
                  details.profile?.currency,
                )}
              </dd>
            </div>
            <div className="rounded-lg bg-background p-3">
              <dt className="text-xs text-muted-foreground">Day low</dt>
              <dd className="mt-2 font-mono text-sm font-medium">
                {formatCurrency(
                  details.quote?.low ?? null,
                  details.profile?.currency,
                )}
              </dd>
            </div>
            <div className="rounded-lg bg-background p-3">
              <dt className="text-xs text-muted-foreground">Previous close</dt>
              <dd className="mt-2 font-mono text-sm font-medium">
                {formatCurrency(
                  details.quote?.previousClose ?? null,
                  details.profile?.currency,
                )}
              </dd>
            </div>
            <div className="rounded-lg bg-background p-3">
              <dt className="text-xs text-muted-foreground">IPO date</dt>
              <dd className="mt-2 font-mono text-sm font-medium">
                {details.profile?.ipo || "—"}
              </dd>
            </div>
          </dl>
        </section>

        <section
          aria-labelledby="company-profile-heading"
          className="rounded-2xl border border-border bg-surface p-5"
        >
          <h2 className="font-semibold" id="company-profile-heading">
            Company profile
          </h2>
          <dl className="mt-4 space-y-4">
            <div>
              <dt className="text-xs text-muted-foreground">Industry</dt>
              <dd className="mt-1 text-sm">
                {details.profile?.finnhubIndustry || "Not available"}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">Exchange</dt>
              <dd className="mt-1 text-sm">
                {details.profile?.exchange || "Not available"}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">Headquarters</dt>
              <dd className="mt-1 text-sm">
                {details.profile?.country || "Not available"}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">Website</dt>
              <dd className="mt-1 text-sm">
                {website ? (
                  <a
                    className="break-all text-accent hover:underline"
                    href={website}
                    rel="noreferrer"
                    target="_blank"
                  >
                    {website}
                  </a>
                ) : (
                  "Not available"
                )}
              </dd>
            </div>
          </dl>
        </section>
      </div>

      <section aria-labelledby="latest-news-heading">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="text-sm font-medium text-accent">Company coverage</p>
            <h2
              className="mt-1 text-2xl font-semibold tracking-tight"
              id="latest-news-heading"
            >
              Latest news
            </h2>
          </div>
          <span className="text-xs text-muted-foreground">Past 7 days</span>
        </div>

        {details.newsMessage ? (
          <p
            className="mt-4 rounded-lg border border-border bg-surface px-4 py-3 text-sm text-muted-foreground"
            role="status"
          >
            {details.newsMessage}
          </p>
        ) : latestNews.length === 0 ? (
          <p className="mt-4 rounded-xl border border-border bg-surface px-5 py-8 text-sm text-muted-foreground">
            No recent news is available for {symbol}.
          </p>
        ) : (
          <ul className="mt-4 grid gap-3 md:grid-cols-2">
            {latestNews.map((item) => {
              const articleUrl = safeHttpUrl(item.url);

              return (
                <li
                  className="rounded-xl border border-border bg-surface p-5"
                  key={item.id}
                >
                  <p className="text-xs text-muted-foreground">
                    {item.source} · {formatNewsDate(item.datetime)}
                  </p>
                  <h3 className="mt-3 font-medium leading-snug">
                    {articleUrl ? (
                      <a
                        className="hover:text-accent"
                        href={articleUrl}
                        rel="noreferrer"
                        target="_blank"
                      >
                        {item.headline}
                      </a>
                    ) : (
                      item.headline
                    )}
                  </h3>
                  {item.summary && (
                    <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-muted-foreground">
                      {item.summary}
                    </p>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <p className="border-t border-border pt-4 text-xs leading-relaxed text-muted-foreground">
        Market data and news are provided by Finnhub. Information is for
        educational purposes only and is not financial advice.
      </p>
    </article>
  );
}
