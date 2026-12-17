import "server-only";

import { Alert } from "@/models/alert";
import { Watchlist } from "@/models/watchlist";
import { connectToDatabase } from "@/lib/db/mongoose";
import { getEnv } from "@/lib/env";
import {
  getFinnhubApiErrorMessage,
  getCompanyProfile,
  getStockQuote,
} from "@/lib/services/finnhub";
import { stockSymbolSchema } from "@/lib/validators/stocks";
import type { WatchlistData, WatchlistItem } from "@/types/watchlist";

type StoredWatchlistEntry = {
  symbol: string;
  company: string;
  addedAt: Date;
};

async function captureFinnhubResult<T>(
  request: () => Promise<T>,
): Promise<{ value: T | null; error: string | null }> {
  try {
    return { value: await request(), error: null };
  } catch (error) {
    const message = getFinnhubApiErrorMessage(error);
    if (message !== null) {
      return { value: null, error: message };
    }

    throw error;
  }
}

async function createWatchlistItem(
  entry: StoredWatchlistEntry,
  hasActiveAlert: boolean,
  marketDataEnabled: boolean,
): Promise<{ item: WatchlistItem; marketDataMessage: string | null }> {
  if (!marketDataEnabled) {
    return {
      item: {
        symbol: entry.symbol,
        company: entry.company,
        addedAt: entry.addedAt.toISOString(),
        currentPrice: null,
        change: null,
        percentChange: null,
        marketCapitalization: null,
        currency: null,
        hasActiveAlert,
      },
      marketDataMessage:
        "Configure FINNHUB_API_KEY to display live prices and market capitalization.",
    };
  }

  const [quoteResult, profileResult] = await Promise.all([
    captureFinnhubResult(() => getStockQuote(entry.symbol)),
    captureFinnhubResult(() => getCompanyProfile(entry.symbol)),
  ]);
  const profile = profileResult.value;

  return {
    item: {
      symbol: entry.symbol,
      company: entry.company,
      addedAt: entry.addedAt.toISOString(),
      currentPrice: quoteResult.value?.currentPrice ?? null,
      change: quoteResult.value?.change ?? null,
      percentChange: quoteResult.value?.percentChange ?? null,
      marketCapitalization: profile?.marketCapitalization ?? null,
      currency: profile?.currency ?? null,
      hasActiveAlert,
    },
    marketDataMessage:
      quoteResult.error ?? profileResult.error ?? null,
  };
}

async function findActiveAlertSymbols(userId: string): Promise<Set<string>> {
  const alerts = await Alert.find({ userId, active: true })
    .select({ symbol: 1, _id: 0 })
    .lean()
    .exec();
  return new Set(alerts.map(({ symbol }) => symbol));
}

export async function getWatchlist(userId: string): Promise<WatchlistData> {
  await connectToDatabase();

  const [entries, activeAlertSymbols] = await Promise.all([
    Watchlist.find({ userId }).sort({ addedAt: -1 }).lean().exec(),
    findActiveAlertSymbols(userId),
  ]);
  const marketDataEnabled = Boolean(getEnv().FINNHUB_API_KEY);
  const enrichedEntries = await Promise.all(
    entries.map((entry) =>
      createWatchlistItem(
        entry,
        activeAlertSymbols.has(entry.symbol),
        marketDataEnabled,
      ),
    ),
  );
  const marketDataMessage = enrichedEntries.find(
    ({ marketDataMessage }) => marketDataMessage !== null,
  )?.marketDataMessage ??
    (marketDataEnabled
      ? null
      : "Configure FINNHUB_API_KEY to display live prices and market capitalization.");

  return {
    items: enrichedEntries.map(({ item }) => item),
    marketDataMessage,
  };
}

export async function addStockToWatchlist(
  userId: string,
  input: { symbol: string; company: string },
): Promise<{ item: WatchlistItem; marketDataMessage: string | null }> {
  const symbol = stockSymbolSchema.parse(input.symbol).toUpperCase();
  await connectToDatabase();

  let entry;
  try {
    entry = await Watchlist.findOneAndUpdate(
      { userId, symbol },
      {
        $setOnInsert: {
          userId,
          symbol,
          company: input.company,
        },
      },
      {
        upsert: true,
        new: true,
        runValidators: true,
        setDefaultsOnInsert: true,
      },
    )
      .lean()
      .exec();
  } catch (error) {
    const isDuplicateKey =
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === 11000;
    if (!isDuplicateKey) {
      throw error;
    }

    entry = await Watchlist.findOne({ userId, symbol }).lean().exec();
  }

  if (!entry) {
    throw new Error("The stock could not be saved to the watchlist.");
  }

  const hasActiveAlert = Boolean(
    await Alert.exists({ userId, symbol, active: true }).exec(),
  );
  return createWatchlistItem(
    entry,
    hasActiveAlert,
    Boolean(getEnv().FINNHUB_API_KEY),
  );
}

export async function removeStockFromWatchlist(
  userId: string,
  rawSymbol: string,
): Promise<void> {
  const symbol = stockSymbolSchema.parse(rawSymbol).toUpperCase();
  await connectToDatabase();
  await Watchlist.deleteOne({ userId, symbol }).exec();
}

export async function isStockInWatchlist(
  userId: string,
  rawSymbol: string,
): Promise<boolean> {
  const symbol = stockSymbolSchema.parse(rawSymbol).toUpperCase();
  await connectToDatabase();
  return Boolean(await Watchlist.exists({ userId, symbol }).exec());
}
