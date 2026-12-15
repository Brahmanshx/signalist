# Signalist

Signalist is an event-driven stock tracking application built with Next.js, TypeScript, and Tailwind CSS.

## Requirements

- Node.js 20.9 or newer
- npm

## Local development

1. Copy `.env.example` to `.env.local`.
2. Set `MONGODB_URI` to your database connection string and `BETTER_AUTH_SECRET` to a random secret with at least 32 characters.
3. Configure the integration credentials for the features you enable.
4. Install dependencies and start the development server:

   ```bash
   npm install
   npm run dev
   ```

Open [http://localhost:3000](http://localhost:3000). Environment variables are validated when the Next.js server starts; invalid values are reported with the affected variable names.

## Project scripts

- `npm run dev` — start the local development server
- `npm run build` — create a production build
- `npm run start` — serve the production build
- `npm run lint` — run ESLint
- `npm run inngest:dev` — start the local Inngest development server

## Environment configuration

`.env.example` documents the variables used by the app. Integration credentials can remain unset until their corresponding feature is implemented; configured OAuth, Inngest, and SMTP credentials must be supplied as complete groups.

## Database

Set `MONGODB_URI` to a MongoDB Atlas or local MongoDB connection string before calling `connectToDatabase()` from `lib/db/mongoose.ts`. The connection and in-flight connection promise are cached on `globalThis`, which prevents duplicate pools during development hot reloads and reuses a pool across warm serverless invocations. The pool is capped at 10 connections per server instance.

Mongoose owns only the application collections in `models/`. Better Auth owns its user, session, and account collections; `UserProfile.userId` stores the corresponding Better Auth string ID and has a unique index.

Indexes support the main access patterns:

- `UserProfile.userId` is unique so each account has one profile.
- `WatchlistEntry.userId + symbol` is unique to prevent duplicate symbols per user; `userId + addedAt` supports a user's newest-first list.
- `Alert.active + symbol` supports scheduled checks of active alerts by symbol; `userId + createdAt` supports per-user history.
- `Notification.userId + createdAt` supports the newest-first feed; `userId + read + createdAt` supports unread-only queries.

Watchlist `company` is a snapshot stored with the symbol so table reads do not need a profile lookup. Refresh it when the entry is re-added or refreshed from market data.

## Authentication

Better Auth serves its endpoints at `/api/auth/*` and stores its own user, session, and account data through the MongoDB adapter, sharing the Mongoose MongoClient pool. Configure `BETTER_AUTH_URL` for the canonical app URL; `NEXT_PUBLIC_APP_URL` is used as a fallback. Google sign-in is enabled only when both `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` are set. Add `<BETTER_AUTH_URL>/api/auth/callback/google` to the Google OAuth client's authorized redirect URIs.

Users can create an account at `/sign-up`, where their country, investment goals, risk tolerance, and preferred industry are validated and saved to `UserProfile`. OAuth users without a profile are sent through `/onboarding`. The Next.js 16 `proxy.ts` uses a cookie-presence check only for fast redirects; protected layouts and server actions verify the session against Better Auth before accessing user data.

## Inngest welcome email

Better Auth emits the typed `app/user.created` event after creating a user. The `send-welcome-email` Inngest function generates the email body with Gemini and delivers it through SMTP in separate retryable steps. Deterministic event IDs, function idempotency, and per-user concurrency prevent duplicate welcome emails from repeated user-created events.

For local development, set `INNGEST_DEV=1`, configure `GEMINI_API_KEY` and all SMTP values in `.env.local`, then start both processes in separate terminals:

```bash
npm run dev
npm run inngest:dev
```

The local Inngest server discovers `http://localhost:3000/api/inngest`. In production, set `INNGEST_EVENT_KEY` and `INNGEST_SIGNING_KEY` from the Inngest app, configure Gemini and SMTP credentials, and register the deployed `/api/inngest` URL in Inngest Cloud. The endpoint rejects production requests when the required Inngest keys are missing.

## Price alerts and notifications

The protected `/alerts` page creates and manages user-scoped alerts and displays recent in-app notifications. Alerts can also be created from a stock details page. `app/alert.created` validates and idempotently registers each alert; a weekday hourly cron checks distinct active symbols in small quote batches and fans out `app/alert.triggered` events. The evaluator gates checks to 10:00–15:59 US Eastern time (which automatically follows daylight saving time). `once` alerts deactivate after firing, `daily` alerts can fire no more often than every 24 hours, and `always` alerts can fire once per hourly evaluation. Triggered events create a deduplicated in-app notification and send an email in separate retryable steps.

The existing Finnhub, Inngest, and SMTP settings are required to operate this workflow: set `FINNHUB_API_KEY`, configure the local Inngest dev server as above or use Inngest Cloud keys, and set all SMTP values. Failed registration, quote checks, or notification delivery are retried by Inngest and logged after retries are exhausted. The `alerts.active + symbol` index supports scheduled symbol checks; notifications use a unique `(userId, dedupeKey)` partial index so alert retries cannot create duplicate in-app entries.

## Stock search and Finnhub

Set `FINNHUB_API_KEY` in `.env.local` to enable market-data requests. The key stays on the server and is sent to Finnhub in the `X-Finnhub-Token` header. The authenticated stock search is available from the protected app shell with the search button or Ctrl/Cmd+K; results are debounced and selecting a result navigates to `/stocks/[symbol]`.

The typed Finnhub service in `lib/services/finnhub.ts` validates provider responses and exposes symbol search, quotes, company profiles, and company news. With Next.js Cache Components enabled, search and news use minute-scale caching, quotes use seconds, and company profiles use hours. A per-process request budget and cooldown handle bursts and provider HTTP 429 responses; this limiter is local to each warm server process, so it is not a shared distributed quota across Vercel instances. Configure an account-level Finnhub limit accordingly.

## Watchlist

The protected `/watchlist` page supports debounced Finnhub search, optimistic add/remove interactions, and a user-scoped table with quote, daily change, market capitalization, and active-alert status. Server Actions validate every symbol and company field and use the authenticated session's user ID for all database queries; the database's unique `(userId, symbol)` index also makes repeated adds idempotent. Company names are stored as watchlist snapshots to avoid a profile lookup for the name on each table render. Finnhub reports profile market capitalization in millions, which the UI converts for compact display. Without `FINNHUB_API_KEY`, saved symbols remain available and an explicit notice explains why live market values are blank.

## Stock details

The protected `/stocks/[symbol]` route validates the URL symbol, then loads cached Finnhub quote, profile, and seven-day news data through the server service layer. It embeds TradingView's interactive advanced chart in a responsive lazy-loading iframe, displays company statistics and safe external news links, and provides an authenticated add-to-watchlist action. Price-alert creation will connect here with the Inngest-backed alert lifecycle in Phase 8; it is intentionally not persisted before scheduled evaluation is available.
