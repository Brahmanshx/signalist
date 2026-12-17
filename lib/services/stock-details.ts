import "server-only";

import { getEnv } from "@/lib/env";
import {
  getFinnhubApiErrorMessage,
  getCompanyNews,
  getCompanyProfile,
  getStockQuote,
} from "@/lib/services/finnhub";
import { stockSymbolSchema } from "@/lib/validators/stocks";
import type {
  CompanyNewsItem,
  CompanyProfile,
  FinnhubQuote,
} from "@/types/stock";
import type { StockDetailsData } from "@/types/stock-details";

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

export async function getStockDetails(
  rawSymbol: string,
): Promise<StockDetailsData> {
  const symbol = stockSymbolSchema.parse(rawSymbol).toUpperCase();
  if (!getEnv().FINNHUB_API_KEY) {
    const unavailableMessage =
      "Configure FINNHUB_API_KEY to load live market data.";
    return {
      profile: null,
      quote: null,
      news: [],
      marketDataMessage: unavailableMessage,
      newsMessage: unavailableMessage,
    };
  }

  const to = new Date();
  const from = new Date(to);
  from.setUTCDate(from.getUTCDate() - 7);
  const fromDate = from.toISOString().slice(0, 10);
  const toDate = to.toISOString().slice(0, 10);
  const requests: [
    Promise<{ value: CompanyProfile | null; error: string | null }>,
    Promise<{ value: FinnhubQuote | null; error: string | null }>,
    Promise<{ value: CompanyNewsItem[] | null; error: string | null }>,
  ] = [
    captureFinnhubResult(() => getCompanyProfile(symbol)),
    captureFinnhubResult(() => getStockQuote(symbol)),
    captureFinnhubResult(() => getCompanyNews(symbol, fromDate, toDate)),
  ];
  const [profileResult, quoteResult, newsResult] = await Promise.all(requests);

  return {
    profile: profileResult.value,
    quote: quoteResult.value,
    news: newsResult.value ?? [],
    marketDataMessage:
      profileResult.error ?? quoteResult.error ?? null,
    newsMessage: newsResult.error,
  };
}
