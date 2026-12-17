import Link from "next/link";
import { Suspense } from "react";

import { SignOutButton } from "@/components/auth/sign-out-button";
import { SearchCommand } from "@/components/stocks/search-command";
import { requireSession } from "@/lib/auth-session";
import { isAdminUserIdAllowed } from "@/lib/env";

export default function ProtectedLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <Suspense
      fallback={
        <main className="mx-auto w-full max-w-6xl px-4 py-12">
          <div
            className="h-8 w-48 animate-pulse rounded bg-surface-raised"
            aria-label="Loading your account"
          />
        </main>
      }
    >
      <AuthenticatedShell>{children}</AuthenticatedShell>
    </Suspense>
  );
}

async function AuthenticatedShell({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const session = await requireSession();
  const isAdmin = isAdminUserIdAllowed(session.user.id);

  return (
    <div className="min-h-full">
      <header className="border-b border-border bg-surface">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-4">
          <Link className="text-lg font-semibold tracking-tight" href="/dashboard">
            Signalist<span className="text-accent">.</span>
          </Link>
          <nav aria-label="Primary navigation" className="mr-auto">
            <Link
              className="rounded-md border border-positive/25 bg-positive/10 px-3 py-2 text-sm font-semibold text-positive transition-colors hover:bg-positive/20"
              href="/watchlist"
            >
              Watchlist
            </Link>
            <Link
              className="rounded-md px-3 py-2 text-sm text-muted-foreground transition-colors hover:bg-surface-raised hover:text-foreground"
              href="/alerts"
            >
              Alerts
            </Link>
            <Link
              className="rounded-md px-3 py-2 text-sm text-muted-foreground transition-colors hover:bg-surface-raised hover:text-foreground"
              href="/settings"
            >
              Settings
            </Link>
            {isAdmin && (
              <Link
                className="rounded-md px-3 py-2 text-sm text-muted-foreground transition-colors hover:bg-surface-raised hover:text-foreground"
                href="/admin/updates"
              >
                Admin updates
              </Link>
            )}
          </nav>
          <div className="flex items-center gap-4">
            <SearchCommand />
            <span className="hidden text-sm text-muted-foreground sm:inline">
              {session.user.name || session.user.email}
            </span>
            <SignOutButton />
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl px-4 py-8">{children}</main>
    </div>
  );
}
