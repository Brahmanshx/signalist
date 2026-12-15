import Link from "next/link";

export default function HomePage() {
  return (
    <main className="flex min-h-full flex-1 items-center px-4 py-16">
      <section className="mx-auto w-full max-w-5xl">
        <Link className="text-xl font-semibold tracking-tight" href="/">
          Signalist<span className="text-accent">.</span>
        </Link>

        <div className="max-w-3xl py-24 sm:py-32">
          <p className="mb-5 text-sm font-semibold uppercase tracking-[0.18em] text-accent">
            Stock tracking, tuned to you
          </p>
          <h1 className="text-5xl font-semibold leading-tight tracking-tight sm:text-7xl">
            Track the market.
            <br />
            Understand the signal.
          </h1>
          <p className="mt-6 max-w-2xl text-lg leading-8 text-muted-foreground">
            Build a focused watchlist, follow the market, and get insights shaped
            around your investing goals.
          </p>
          <div className="mt-9 flex flex-wrap gap-3">
            <Link
              className="rounded-lg bg-accent px-5 py-3 font-semibold text-background transition-opacity hover:opacity-90"
              href="/sign-up"
            >
              Create your account
            </Link>
            <Link
              className="rounded-lg border border-border bg-surface px-5 py-3 font-medium hover:bg-surface-raised"
              href="/sign-in"
            >
              Sign in
            </Link>
          </div>
          <p className="mt-8 text-xs text-muted-foreground">
            Market data is for informational purposes only and is not investment
            advice.
          </p>
        </div>
      </section>
    </main>
  );
}
