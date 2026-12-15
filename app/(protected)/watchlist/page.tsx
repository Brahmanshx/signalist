import { redirect } from "next/navigation";

import { WatchlistManager } from "@/components/watchlist/watchlist-manager";
import { requireSession } from "@/lib/auth-session";
import { getWatchlist } from "@/lib/services/watchlist";
import { hasUserProfile } from "@/lib/services/user-profile";

export default async function WatchlistPage() {
  const session = await requireSession();
  if (!(await hasUserProfile(session.user.id))) {
    redirect("/onboarding");
  }

  const { items, marketDataMessage } = await getWatchlist(session.user.id);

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
      <WatchlistManager
        initialItems={items}
        marketDataMessage={marketDataMessage}
      />
    </section>
  );
}
