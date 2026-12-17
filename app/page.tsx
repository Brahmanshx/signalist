import { Suspense } from "react";
import Link from "next/link";

import { IndexChart } from "@/components/landing/index-chart";
import { MarketPulse } from "@/components/landing/market-pulse";
import { TrendingNews } from "@/components/landing/trending-news";
import { MARKET_INDICES } from "@/lib/market-indices";

export default function HomePage() {
  return (
    <main className="min-h-full flex-1 px-4 pb-16">
      <div className="mx-auto w-full max-w-7xl">
        <header className="flex items-center justify-between border-b border-border py-5">
          <Link className="text-xl font-semibold tracking-tight" href="/">
            Signalist<span className="text-positive">.</span>
          </Link>
          <nav aria-label="Account" className="flex items-center gap-3">
            <Link
              className="rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
              href="/sign-in"
            >
              Sign in
            </Link>
            <Link
              className="rounded-lg bg-positive px-4 py-2.5 text-sm font-bold text-[#07150e] shadow-[0_0_24px_rgba(66,211,146,0.22)] transition-colors hover:bg-[#62e6a8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-positive"
              href="/sign-up"
            >
              Create account
            </Link>
          </nav>
        </header>

        <section className="grid gap-10 py-16 sm:py-20 lg:grid-cols-[1.2fr_0.8fr] lg:items-end lg:gap-16">
          <div>
            <p className="mb-5 text-sm font-semibold uppercase tracking-[0.18em] text-positive">
              Stock tracking, tuned to you
            </p>
            <h1 className="text-5xl font-semibold leading-tight tracking-tight sm:text-7xl">
              Track the market.
              <br />
              Understand the signal.
            </h1>
            <p className="mt-6 max-w-2xl text-lg leading-8 text-muted-foreground">
              Follow major market indexes, explore the latest financial news,
              and build a watchlist shaped around your investing goals.
            </p>
            <div className="mt-9 flex flex-wrap gap-3">
              <Link
                className="rounded-lg bg-positive px-6 py-3.5 font-bold text-[#07150e] shadow-[0_0_30px_rgba(66,211,146,0.25)] transition-all hover:-translate-y-0.5 hover:bg-[#62e6a8] hover:shadow-[0_0_36px_rgba(66,211,146,0.38)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-positive"
                href="/sign-up"
              >
                Create your account
              </Link>
              <Link
                className="rounded-lg border border-border bg-surface px-5 py-3.5 font-medium transition-colors hover:bg-surface-raised"
                href="/sign-in"
              >
                Sign in
              </Link>
            </div>
            <p className="mt-6 text-xs text-muted-foreground">
              Market information is for educational purposes only and is not
              investment advice.
            </p>
          </div>
          <aside className="rounded-2xl border border-positive/20 bg-gradient-to-br from-positive/10 via-surface to-surface p-6 sm:p-8">
            <p className="text-sm font-semibold text-positive">Signalist</p>
            <p className="mt-3 text-2xl font-semibold leading-snug tracking-tight">
              Less noise.
              <br />
              More signal.
            </p>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
              Keep your favorite companies close, set price alerts, and
              understand what is moving the market.
            </p>
          </aside>
        </section>

        <section
          aria-labelledby="market-overview-heading"
          className="space-y-6 border-t border-border pt-10"
        >
          <header>
            <p className="text-sm font-semibold uppercase tracking-[0.16em] text-positive">
              Market overview
            </p>
            <h2
              className="mt-2 text-3xl font-semibold tracking-tight"
              id="market-overview-heading"
            >
              A clearer view of today’s market
            </h2>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">
              Follow daily moves in the S&amp;P 500, Nasdaq 100, and Dow Jones,
              alongside the latest market headlines.
            </p>
          </header>

          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {MARKET_INDICES.map((index) => (
              <IndexChart key={index.chartSymbol} {...index} />
            ))}
          </div>

          <div className="grid items-start gap-5 lg:grid-cols-[0.85fr_1.15fr]">
            <Suspense fallback={<MarketPulseLoading />}>
              <MarketPulse />
            </Suspense>
            <Suspense fallback={<TrendingNewsLoading />}>
              <TrendingNews />
            </Suspense>
          </div>
        </section>

        <footer className="mt-12 flex flex-col gap-3 border-t border-border pt-5 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <p>Charts by TradingView · Market data and news by Finnhub</p>
          <p>For informational purposes only. Not financial advice.</p>
        </footer>
      </div>
    </main>
  );
}

function MarketPulseLoading() {
  return (
    <section
      className="space-y-5 rounded-2xl border border-border bg-surface p-5"
      role="status"
    >
      <p className="text-sm font-medium text-positive">Today’s snapshot</p>
      <h2 className="text-xl font-semibold">Loading market conditions</h2>
      <div aria-hidden="true" className="space-y-5 pt-2">
        {MARKET_INDICES.map((index) => (
          <div className="flex justify-between gap-5" key={index.quoteSymbol}>
            <div className="h-10 w-32 animate-pulse rounded bg-surface-raised" />
            <div className="h-10 w-24 animate-pulse rounded bg-surface-raised" />
          </div>
        ))}
      </div>
    </section>
  );
}

function TrendingNewsLoading() {
  return (
    <section
      className="space-y-5 rounded-2xl border border-border bg-surface p-5 sm:p-6"
      role="status"
    >
      <p className="text-sm font-medium text-positive">Across the markets</p>
      <h2 className="text-xl font-semibold tracking-tight">
        Trending market news
      </h2>
      <div aria-hidden="true" className="space-y-5 pt-2">
        {Array.from({ length: 4 }, (_, index) => (
          <div className="space-y-2" key={index}>
            <div className="h-3 w-36 animate-pulse rounded bg-surface-raised" />
            <div className="h-5 w-full animate-pulse rounded bg-surface-raised" />
          </div>
        ))}
      </div>
    </section>
  );
}
