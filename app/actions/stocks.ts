"use server";

import "server-only";

import { getServerSession } from "@/lib/auth-session";
import { FinnhubApiError, searchStockSymbols } from "@/lib/services/finnhub";
import { stockSearchQuerySchema } from "@/lib/validators/stocks";
import type { StockSearchResult } from "@/types/stock";

type StockSearchActionResult =
  | { success: true; results: StockSearchResult[] }
  | { success: false; message: string };

export async function searchStockSymbolsAction(
  input: unknown,
): Promise<StockSearchActionResult> {
  const result = stockSearchQuerySchema.safeParse(input);
  if (!result.success) {
    return {
      success: false,
      message: result.error.issues[0]?.message ?? "Enter a valid search term.",
    };
  }

  const session = await getServerSession();
  if (!session) {
    return {
      success: false,
      message: "Sign in to search stocks.",
    };
  }

  try {
    return {
      success: true,
      results: await searchStockSymbols(result.data.query),
    };
  } catch (error) {
    if (error instanceof FinnhubApiError) {
      return { success: false, message: error.message };
    }

    throw error;
  }
}
