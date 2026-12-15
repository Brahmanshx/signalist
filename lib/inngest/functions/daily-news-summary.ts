import { inngest } from "@/lib/inngest/client";
import { dailySummaryRequestedEvent } from "@/lib/inngest/daily-summary-events";
import {
  createDailySummaryNotification,
  getDailySummaryContext,
} from "@/lib/services/daily-summary";
import { generateDailySummary } from "@/lib/services/ai";
import { getUserEmailAddress } from "@/lib/services/account";
import { getCompanyNews } from "@/lib/services/finnhub";
import { sendDailySummaryEmail } from "@/lib/services/email";

export const dailyNewsSummaryFunction = inngest.createFunction(
  {
    id: "daily-news-summary",
    name: "Generate personalized daily news summary",
    triggers: [dailySummaryRequestedEvent],
    retries: 5,
    idempotency: "event.data.userId + '-' + event.data.date",
    concurrency: [
      { limit: 5 },
      { limit: 1, key: "event.data.userId" },
    ],
    onFailure: async ({ error, event }) => {
      console.error("Daily news summary exhausted its retries.", {
        userId: event.data.event.data.userId,
        date: event.data.event.data.date,
        error: error.message,
      });
    },
  },
  async ({ event, step }) => {
    const context = await step.run("load-user-summary-context", () =>
      getDailySummaryContext(event.data.userId),
    );
    if (!context) {
      return { skipped: "no-summary-preference-or-empty-watchlist" };
    }

    const to = event.data.date;
    const from = new Date(`${to}T00:00:00.000Z`);
    from.setUTCDate(from.getUTCDate() - 1);
    const fromDate = from.toISOString().slice(0, 10);
    const newsBySymbol = await Promise.all(
      context.watchlist.map(async (stock) => {
        const news = await step.run(`fetch-news-${stock.symbol}`, () =>
          getCompanyNews(stock.symbol, fromDate, to),
        );
        return {
          ...stock,
          news: [...news]
            .sort((left, right) => right.datetime - left.datetime)
            .slice(0, 3)
            .map(({ source, headline, summary }) => ({
              source,
              headline: headline.slice(0, 300),
              summary: summary.slice(0, 800),
            })),
        };
      }),
    );
    const summary = await step.run("generate-personalized-summary", () =>
      generateDailySummary({
        country: context.country,
        investmentGoals: context.investmentGoals,
        riskTolerance: context.riskTolerance,
        preferredIndustry: context.preferredIndustry,
        watchlist: newsBySymbol,
        date: event.data.date,
      }),
    );
    const email = await step.run("load-summary-recipient", () =>
      getUserEmailAddress(event.data.userId),
    );

    await step.run("send-daily-summary-email", () =>
      sendDailySummaryEmail({
        email,
        date: event.data.date,
        summary,
      }),
    );
    await step.run("create-summary-notification", () =>
      createDailySummaryNotification(event.data.userId, event.data.date, summary),
    );

    return { sent: true, symbolCount: newsBySymbol.length };
  },
);
