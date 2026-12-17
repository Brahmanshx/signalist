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
- `npm test` — run Vitest service tests
- `npm run test:e2e` — run the Playwright browser smoke test
- `npm run inngest:dev` — start the local Inngest development server

## Environment configuration

`.env.example` documents the variables used by the app. Integration credentials can remain unset while their feature is disabled; configured OAuth, Inngest, and SMTP credentials must be supplied as complete groups.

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

To enable signup mail locally, configure `GEMINI_API_KEY`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, and a verified `SMTP_FROM` address, then keep both `npm run dev` and `npm run inngest:dev` running. A successful account creation queues the welcome email; Inngest retries failed generation or delivery and logs exhausted retries.

## Admin email updates

Set `ADMIN_USER_IDS` to a comma-separated allowlist of Better Auth user IDs (from the MongoDB `user` collection; in MongoDB Compass, find your admin account by email and copy its `_id`). Matching signed-in admins can open `/admin/updates` and queue an announcement to individual recipients through Inngest. Using user IDs avoids granting admin access based on an unverified email address. The fan-out only targets profiles with `emailPreferences.adminUpdates` enabled and checks that preference again immediately before sending. Emails are never sent as a shared multi-recipient message.

Product-update consent is off by default. Users can opt in while signing up or onboarding, and can change the setting later at `/settings`; announcement emails link back to those settings. Admin publishing requires complete SMTP configuration and an explicit broadcast confirmation. Run the local Inngest dev server or configure the production Inngest keys and sync `/api/inngest`, as described above.

## Price alerts and notifications

The protected `/alerts` page creates and manages user-scoped alerts and displays recent in-app notifications. Alerts can also be created from a stock details page. `app/alert.created` validates and idempotently registers each alert; a weekday hourly cron checks distinct active symbols in small quote batches and fans out `app/alert.triggered` events. The evaluator gates checks to 10:00–15:59 US Eastern time (which automatically follows daylight saving time). `once` alerts deactivate after firing, `daily` alerts can fire no more often than every 24 hours, and `always` alerts can fire once per hourly evaluation. Triggered events create a deduplicated in-app notification and send an email in separate retryable steps.

The existing Finnhub, Inngest, and SMTP settings are required to operate this workflow: set `FINNHUB_API_KEY`, configure the local Inngest dev server as above or use Inngest Cloud keys, and set all SMTP values. Failed registration, quote checks, or notification delivery are retried by Inngest and logged after retries are exhausted. The `alerts.active + symbol` index supports scheduled symbol checks; notifications use a unique `(userId, dedupeKey)` partial index so alert retries cannot create duplicate in-app entries.

## AI insights and daily summaries

The stock details page's **Explain this stock** panel uses `GEMINI_API_KEY` to create a structured summary, risks, and potential catalysts from current Finnhub quote, profile, and news data. It validates the response, labels the content as educational, and does not provide a buy/sell recommendation or financial advice. Gemini requests contain relevant stock symbols, public market/news data, and (for daily summaries) onboarding preference categories; account IDs and email addresses are not included in prompts.

The daily summary scheduler runs at 08:00 UTC and fans out one user-scoped workflow per profile with `emailPreferences.dailySummary` enabled. Each workflow loads the user's profile and up to 10 watchlist entries, fetches recent Finnhub news, asks Gemini for a personalized plain-text digest, and sends it by SMTP. Users without a profile preference or a watchlist are skipped. The workflow also stores a deduplicated in-app summary notification. Set `GEMINI_API_KEY`, `FINNHUB_API_KEY`, and all SMTP values to enable the features; failures are retried and logged by Inngest.

## Stock search and Finnhub

Set `FINNHUB_API_KEY` in `.env.local` to enable market-data requests. The key stays on the server and is sent to Finnhub in the `X-Finnhub-Token` header. The authenticated stock search is available from the protected app shell with the search button or Ctrl/Cmd+K; results are debounced and selecting a result navigates to `/stocks/[symbol]`.

The typed Finnhub service in `lib/services/finnhub.ts` validates provider responses and exposes symbol search, quotes, company profiles, and company news. With Next.js Cache Components enabled, search and news use minute-scale caching, quotes use seconds, and company profiles use hours. A per-process request budget and cooldown handle bursts and provider HTTP 429 responses; this limiter is local to each warm server process, so it is not a shared distributed quota across Vercel instances. Configure an account-level Finnhub limit accordingly.

The public landing page shows daily moves for S&P 500, Nasdaq 100, and Dow Jones ETF proxies, TradingView daily charts, and Finnhub's general market headlines. Quotes and headlines require a working `FINNHUB_API_KEY`; chart embeds load independently. Index moves are represented by SPY, QQQ, and DIA respectively, and are labeled as ETF proxies.

## Watchlist

The protected `/watchlist` page supports debounced Finnhub search, optimistic add/remove interactions, and a user-scoped table with quote, daily change, market capitalization, and active-alert status. Server Actions validate every symbol and company field and use the authenticated session's user ID for all database queries; the database's unique `(userId, symbol)` index also makes repeated adds idempotent. Company names are stored as watchlist snapshots to avoid a profile lookup for the name on each table render. Finnhub reports profile market capitalization in millions, which the UI converts for compact display. Without `FINNHUB_API_KEY`, saved symbols remain available and an explicit notice explains why live market values are blank.

## Stock details

The protected `/stocks/[symbol]` route validates the URL symbol, then loads cached Finnhub quote, profile, and seven-day news data through the server service layer. It embeds TradingView's interactive advanced chart in a responsive lazy-loading iframe, displays company statistics and safe external news links, and provides authenticated watchlist, price-alert, and AI explanation actions.

## Testing

Run `npm test` for the focused Vitest service checks. The Playwright smoke test starts Next.js on port 3100 and verifies the public landing page and account entry links; install its Chromium binary once with `npx playwright install chromium`, then run `npm run test:e2e`. The browser smoke test does not need MongoDB or third-party API credentials.

## Vercel deployment

1. Push the repository to GitHub and import it into Vercel as a Next.js project. Keep the default build command (`npm run build`) and Node.js runtime.
2. Create a least-privilege MongoDB Atlas application user and set `MONGODB_URI` in Vercel's Production environment. If Atlas network access is restricted, use Vercel static egress/private networking where available and allowlist those addresses. Do not rely on a fixed default Vercel outbound IP; avoid `0.0.0.0/0` for production.
3. Configure the production environment variables in `.env.example`: `MONGODB_URI`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `NEXT_PUBLIC_APP_URL`, `FINNHUB_API_KEY`, `GEMINI_API_KEY`, `INNGEST_EVENT_KEY`, `INNGEST_SIGNING_KEY`, `ADMIN_USER_IDS`, and `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `SMTP_FROM`. Set `BETTER_AUTH_URL` and `NEXT_PUBLIC_APP_URL` to the canonical HTTPS deployment URL. Google OAuth variables are optional; if enabled, add the production `/api/auth/callback/google` URL to the provider's authorized redirect URIs.
4. Verify the SMTP sender/domain with the mail provider and use TLS (port 465 secure or port 587 STARTTLS). Keep all credentials server-only; only `NEXT_PUBLIC_APP_URL` is intended for browser exposure.
5. Create or select the Signalist app in Inngest Cloud, add the production event/signing keys to Vercel, and sync `https://<your-production-domain>/api/inngest` from the Inngest dashboard. Confirm the welcome, alert, and daily summary functions are discovered and their cron schedules are active.
6. Deploy, then smoke-test sign-up, watchlist, stock details, alerts, and the Inngest dashboard. Use Inngest run history to verify scheduled summaries and alert workflows; use provider dashboards to diagnose MongoDB, Finnhub, Gemini, and SMTP failures.

Vercel functions may cold-start and each warm instance owns a cached MongoDB pool; the configured pool limit is per instance, not global. Size Atlas connection limits for expected function concurrency. The Finnhub request budget is also process-local, so account for multiple instances and the Inngest quote/news workload when selecting a provider plan. Durable retries and long-running stages belong in Inngest steps, not request handlers.
