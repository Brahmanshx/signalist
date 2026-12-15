# Signalist

Signalist is an event-driven stock tracking application built with Next.js, TypeScript, and Tailwind CSS.

## Requirements

- Node.js 20.9 or newer
- npm

## Local development

1. Copy `.env.example` to `.env.local`.
2. Set `BETTER_AUTH_SECRET` to a random secret with at least 32 characters.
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
