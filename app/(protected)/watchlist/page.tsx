import { Suspense } from "react";
import { redirect } from "next/navigation";

import { WatchlistManager } from "@/components/watchlist/watchlist-manager";
import { requireSession } from "@/lib/auth-session";
import { getWatchlist } from "@/lib/services/watchlist";
import { hasUserProfile } from "@/lib/services/user-profile";

export default function WatchlistPage() {
  return (
    <section className="space-y-8">
      <header>
        <p className="text-sm font-medium text-accent">Personal portfolio</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight">Watchlist</h1>
        <p className="mt-3 max-w-2xl text-muted-foreground">
          Keep an eye on the stocks you care about and track their latest market
          movement.
        </p>
      </header>
      <Suspense fallback={<WatchlistLoading />}>
        <WatchlistContent />
      </Suspense>
    </section>
  );
}

async function WatchlistContent() {
  const session = await requireSession();
  if (!(await hasUserProfile(session.user.id))) {
    redirect("/onboarding");
  }

  const { items, marketDataMessage } = await getWatchlist(session.user.id);

  return (
    <WatchlistManager
      initialItems={items}
      marketDataMessage={marketDataMessage}
    />
  );
}

function WatchlistLoading() {
  return (
    <div aria-label="Loading watchlist" className="space-y-6" role="status">
      <span className="sr-only">Loading your watchlist</span>
      <section
        aria-hidden="true"
        className="space-y-4 rounded-2xl border border-border bg-surface p-5"
      >
        <div className="h-5 w-32 animate-pulse rounded bg-surface-raised" />
        <div className="h-4 w-56 animate-pulse rounded bg-surface-raised" />
        <div className="h-11 w-full animate-pulse rounded-lg bg-surface-raised" />
      </section>
      <section
        aria-hidden="true"
        className="overflow-hidden rounded-2xl border border-border bg-surface"
      >
        <div className="space-y-2 border-b border-border px-5 py-4">
          <div className="h-5 w-36 animate-pulse rounded bg-surface-raised" />
          <div className="h-4 w-20 animate-pulse rounded bg-surface-raised" />
        </div>
        <div className="space-y-4 p-5">
          {Array.from({ length: 4 }, (_, index) => (
            <div
              className="h-10 animate-pulse rounded bg-surface-raised"
              key={index}
            />
          ))}
        </div>
      </section>
    </div>
  );
}
