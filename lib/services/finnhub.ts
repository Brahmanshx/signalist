import "server-only";

import { cacheLife, cacheTag } from "next/cache";
import { z } from "zod";

import { getEnv } from "@/lib/env";
import {
  newsDateSchema,
  stockSearchQuerySchema,
  stockSymbolSchema,
} from "@/lib/validators/stocks";
import type {
  CompanyNewsItem,
  CompanyProfile,
  FinnhubQuote,
  StockSearchResult,
} from "@/types/stock";

const BASE_URL = "https://finnhub.io/api/v1/";
const RATE_LIMIT_WINDOW_MS = 60_000;
const MAX_REQUESTS_PER_WINDOW = 50;

const symbolSearchResponseSchema = z.object({
  count: z.number().int().nonnegative(),
  result: z.array(
    z.object({
      description: z.string(),
      displaySymbol: z.string(),
      symbol: z.string(),
      type: z.string(),
    }),
  ),
}) satisfies z.ZodType<{ count: number; result: StockSearchResult[] }>;

const nullableNumberSchema = z.number().finite().nullable();

const quoteResponseSchema = z.object({
  c: nullableNumberSchema,
  d: nullableNumberSchema,
  dp: nullableNumberSchema,
  h: nullableNumberSchema,
  l: nullableNumberSchema,
  o: nullableNumberSchema,
  pc: nullableNumberSchema,
  t: z.number().int().nullable(),
});

const companyProfileResponseSchema = z.object({
  country: z.string().optional(),
  currency: z.string().optional(),
  exchange: z.string().optional(),
  ipo: z.string().optional(),
  marketCapitalization: z.number().finite().optional(),
  name: z.string().optional(),
  phone: z.string().optional(),
  shareOutstanding: z.number().finite().optional(),
  ticker: z.string().optional(),
  weburl: z.string().optional(),
  logo: z.string().optional(),
  finnhubIndustry: z.string().optional(),
}) satisfies z.ZodType<CompanyProfile>;

const companyNewsResponseSchema = z.array(
  z.object({
    category: z.string(),
    datetime: z.number().int(),
    headline: z.string(),
    id: z.number().int(),
    image: z.string(),
    related: z.string(),
    source: z.string(),
    summary: z.string(),
    url: z
      .string()
      .url()
      .refine(
        (value) => value.startsWith("https://") || value.startsWith("http://"),
      ),
  }),
) satisfies z.ZodType<CompanyNewsItem[]>;

type RateLimiterState = {
  requestTimestamps: number[];
  blockedUntil: number;
};

declare global {
  var __signalistFinnhubRateLimiter: RateLimiterState | undefined;
}

const rateLimiter =
  globalThis.__signalistFinnhubRateLimiter ??
  (globalThis.__signalistFinnhubRateLimiter = {
    requestTimestamps: [],
    blockedUntil: 0,
  });

export class FinnhubApiError extends Error {
  constructor(
    message: string,
    readonly statusCode: number,
    readonly retryAfterMs: number | null = null,
  ) {
    super(message);
    this.name = "FinnhubApiError";
  }
}

export function getFinnhubApiErrorMessage(error: unknown): string | null {
  if (error instanceof FinnhubApiError) {
    return error.message;
  }

  if (
    typeof error === "object" &&
    error !== null &&
    "name" in error &&
    error.name === "FinnhubApiError" &&
    "message" in error &&
    typeof error.message === "string"
  ) {
    return error.message;
  }

  return null;
}

function parseRetryAfterMs(header: string | null): number {
  if (!header) {
    return RATE_LIMIT_WINDOW_MS;
  }

  const seconds = Number(header);
  if (Number.isFinite(seconds)) {
    return Math.max(1_000, seconds * 1_000);
  }

  const retryAt = Date.parse(header);
  return Number.isNaN(retryAt)
    ? RATE_LIMIT_WINDOW_MS
    : Math.max(1_000, retryAt - Date.now());
}

function reserveFinnhubRequest(): void {
  const now = Date.now();

  if (now < rateLimiter.blockedUntil) {
    const retryAfterMs = rateLimiter.blockedUntil - now;
    throw new FinnhubApiError(
      `Market data is rate limited. Try again in ${Math.ceil(retryAfterMs / 1_000)} seconds.`,
      429,
      retryAfterMs,
    );
  }

  while (
    rateLimiter.requestTimestamps.length > 0 &&
    rateLimiter.requestTimestamps[0] <= now - RATE_LIMIT_WINDOW_MS
  ) {
    rateLimiter.requestTimestamps.shift();
  }

  if (rateLimiter.requestTimestamps.length >= MAX_REQUESTS_PER_WINDOW) {
    const retryAfterMs =
      rateLimiter.requestTimestamps[0] + RATE_LIMIT_WINDOW_MS - now;
    throw new FinnhubApiError(
      `Market data request budget reached. Try again in ${Math.ceil(retryAfterMs / 1_000)} seconds.`,
      429,
      retryAfterMs,
    );
  }

  rateLimiter.requestTimestamps.push(now);
}

async function fetchFinnhub<T>(
  path: string,
  params: Record<string, string>,
  schema: z.ZodType<T>,
): Promise<T> {
  const { FINNHUB_API_KEY } = getEnv();
  if (!FINNHUB_API_KEY) {
    throw new FinnhubApiError(
      "Market data is unavailable until FINNHUB_API_KEY is configured.",
      503,
    );
  }

  reserveFinnhubRequest();

  const url = new URL(path, BASE_URL);
  for (const [key, value] of Object.entries(params)) {
    url.searchParams.set(key, value);
  }

  const response = await fetch(url, {
    headers: { "X-Finnhub-Token": FINNHUB_API_KEY },
    cache: "no-store",
    signal: AbortSignal.timeout(10_000),
  });

  if (!response.ok) {
    if (response.status === 401 || response.status === 403) {
      throw new FinnhubApiError(
        "Finnhub rejected the configured API key or access to this endpoint.",
        response.status,
      );
    }

    if (response.status === 429) {
      const retryAfterMs = parseRetryAfterMs(
        response.headers.get("retry-after"),
      );
      rateLimiter.blockedUntil = Date.now() + retryAfterMs;
      throw new FinnhubApiError(
        "Finnhub rate limit reached. Try again shortly.",
        429,
        retryAfterMs,
      );
    }

    throw new FinnhubApiError(
      `Finnhub request failed with HTTP ${response.status}.`,
      response.status,
    );
  }

  const payload: unknown = await response.json();
  const result = schema.safeParse(payload);
  if (!result.success) {
    throw new FinnhubApiError(
      "Finnhub returned data in an unexpected format.",
      502,
    );
  }

  return result.data;
}

async function cachedSymbolSearch(query: string): Promise<StockSearchResult[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag("finnhub-stock-search", `finnhub-stock-search:${query}`);

  const response = await fetchFinnhub(
    "search",
    { q: query },
    symbolSearchResponseSchema,
  );
  return response.result;
}

async function cachedQuote(symbol: string): Promise<FinnhubQuote> {
  "use cache";
  cacheLife("seconds");
  cacheTag("finnhub-stock-quotes", `finnhub-stock-quote:${symbol}`);

  const quote = await fetchFinnhub("quote", { symbol }, quoteResponseSchema);
  return {
    currentPrice: quote.c,
    change: quote.d,
    percentChange: quote.dp,
    high: quote.h,
    low: quote.l,
    open: quote.o,
    previousClose: quote.pc,
    timestamp: quote.t,
  };
}

async function cachedCompanyProfile(
  symbol: string,
): Promise<CompanyProfile | null> {
  "use cache";
  cacheLife("hours");
  cacheTag("finnhub-company-profiles", `finnhub-company-profile:${symbol}`);

  const profile = await fetchFinnhub(
    "stock/profile2",
    { symbol },
    companyProfileResponseSchema,
  );

  if (!profile.name || !profile.ticker) {
    return null;
  }

  return profile;
}

async function cachedCompanyNews(
  symbol: string,
  from: string,
  to: string,
): Promise<CompanyNewsItem[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag("finnhub-company-news", `finnhub-company-news:${symbol}`);

  return fetchFinnhub(
    "company-news",
    { symbol, from, to },
    companyNewsResponseSchema,
  );
}

async function cachedMarketNews(): Promise<CompanyNewsItem[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag("finnhub-market-news", "finnhub-market-news:general");

  return fetchFinnhub(
    "news",
    { category: "general" },
    companyNewsResponseSchema,
  );
}

export async function searchStockSymbols(
  query: string,
): Promise<StockSearchResult[]> {
  const validated = stockSearchQuerySchema.parse({ query });
  const normalizedQuery = validated.query.replace(/\s+/g, " ").toLowerCase();
  return cachedSymbolSearch(normalizedQuery);
}

export async function getStockQuote(symbol: string): Promise<FinnhubQuote> {
  const normalizedSymbol = stockSymbolSchema.parse(symbol).toUpperCase();
  return cachedQuote(normalizedSymbol);
}

export async function getCompanyProfile(
  symbol: string,
): Promise<CompanyProfile | null> {
  const normalizedSymbol = stockSymbolSchema.parse(symbol).toUpperCase();
  return cachedCompanyProfile(normalizedSymbol);
}

export async function getCompanyNews(
  symbol: string,
  from: string,
  to: string,
): Promise<CompanyNewsItem[]> {
  const normalizedSymbol = stockSymbolSchema.parse(symbol).toUpperCase();
  const validatedFrom = newsDateSchema.parse(from);
  const validatedTo = newsDateSchema.parse(to);

  if (validatedFrom > validatedTo) {
    throw new Error("The news start date must be on or before the end date.");
  }

  return cachedCompanyNews(normalizedSymbol, validatedFrom, validatedTo);
}

export async function getMarketNews(): Promise<CompanyNewsItem[]> {
  return cachedMarketNews();
}
