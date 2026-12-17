import "server-only";

import {
  getFinnhubApiErrorMessage,
  getMarketNews,
  getStockQuote,
} from "@/lib/services/finnhub";
import { MARKET_INDICES } from "@/lib/market-indices";
import type { CompanyNewsItem, FinnhubQuote } from "@/types/stock";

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

export async function getMarketIndexReadings(): Promise<{
  readings: Array<{
    name: string;
    quoteSymbol: string;
    proxyName: string;
    quote: FinnhubQuote | null;
  }>;
  error: string | null;
}> {
  const results = await Promise.all(
    MARKET_INDICES.map(async (index) => ({
      index,
      result: await captureFinnhubResult(() => getStockQuote(index.quoteSymbol)),
    })),
  );

  return {
    readings: results.map(({ index, result }) => ({
      name: index.name,
      quoteSymbol: index.quoteSymbol,
      proxyName: index.proxyName,
      quote: result.value,
    })),
    error: results.find(({ result }) => result.error !== null)?.result.error ?? null,
  };
}

export async function getTrendingMarketNews(): Promise<{
  news: CompanyNewsItem[];
  error: string | null;
}> {
  const result = await captureFinnhubResult(() => getMarketNews());
  return {
    news: result.value ?? [],
    error: result.error,
  };
}
