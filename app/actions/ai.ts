"use server";

import "server-only";

import { getServerSession } from "@/lib/auth-session";
import { explainStock } from "@/lib/services/ai";
import { hasUserProfile } from "@/lib/services/user-profile";
import { getStockDetails } from "@/lib/services/stock-details";
import { stockSymbolSchema } from "@/lib/validators/stocks";

type ExplainStockResult =
  | {
      success: true;
      insight: {
        summary: string;
        risks: string[];
        catalysts: string[];
      };
    }
  | { success: false; message: string };

export async function explainStockAction(
  rawSymbol: unknown,
): Promise<ExplainStockResult> {
  const parsed = stockSymbolSchema.safeParse(rawSymbol);
  if (!parsed.success) {
    return { success: false, message: "Choose a valid stock symbol." };
  }

  const session = await getServerSession();
  if (!session) {
    return {
      success: false,
      message: "Your session has expired. Sign in again to request an insight.",
    };
  }
  if (!(await hasUserProfile(session.user.id))) {
    return {
      success: false,
      message: "Complete onboarding before requesting a stock insight.",
    };
  }

  const symbol = parsed.data.toUpperCase();
  try {
    const details = await getStockDetails(symbol);
    if (!details.profile && !details.quote && details.news.length === 0) {
      return {
        success: false,
        message:
          details.marketDataMessage ??
          "Market information is not available for this stock right now.",
      };
    }

    const insight = await explainStock({
      symbol,
      company: details.profile?.name ?? symbol,
      industry: details.profile?.finnhubIndustry ?? null,
      currency: details.profile?.currency ?? null,
      currentPrice: details.quote?.currentPrice ?? null,
      dailyChangePercent: details.quote?.percentChange ?? null,
      news: details.news.slice(0, 8).map(({ source, headline, summary }) => ({
        source,
        headline: headline.slice(0, 300),
        summary: summary.slice(0, 800),
      })),
    });
    return { success: true, insight };
  } catch (error) {
    console.error("Could not generate stock insight.", { symbol, error });
    return {
      success: false,
      message:
        "The stock explanation could not be generated. Check your AI and market-data configuration, then try again.",
    };
  }
}
