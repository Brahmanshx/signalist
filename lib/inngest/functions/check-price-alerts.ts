import { inngest } from "@/lib/inngest/client";
import { alertTriggeredEvent } from "@/lib/inngest/alert-events";
import {
  getActiveAlertsForEvaluation,
  isMarketOpenAt,
  markAlertTriggered,
} from "@/lib/services/alerts";
import { getStockQuote } from "@/lib/services/finnhub";
import type { AlertTriggeredEventData } from "@/lib/validators/alerts";

type EvaluationAlert = Omit<
  Awaited<ReturnType<typeof getActiveAlertsForEvaluation>>[number],
  "lastTriggeredAt"
> & { lastTriggeredAt: Date | string | null };

function isEligible(
  alert: EvaluationAlert,
  evaluatedAt: Date,
): boolean {
  if (!alert.lastTriggeredAt) {
    return true;
  }

  const intervalMs =
    alert.frequency === "daily"
      ? 24 * 60 * 60_000
      : alert.frequency === "always"
        ? 55 * 60_000
        : Number.POSITIVE_INFINITY;
  const lastTriggeredAt = new Date(alert.lastTriggeredAt).getTime();
  return (
    Number.isFinite(lastTriggeredAt) &&
    evaluatedAt.getTime() - lastTriggeredAt >= intervalMs
  );
}

function isTriggered(
  condition: "above" | "below",
  currentPrice: number,
  targetPrice: number,
): boolean {
  return condition === "above"
    ? currentPrice >= targetPrice
    : currentPrice <= targetPrice;
}

function getEventBucket(
  alert: EvaluationAlert,
  evaluatedAt: Date,
): string {
  if (alert.frequency === "once") {
    return "once";
  }
  if (alert.frequency === "daily") {
    return evaluatedAt.toISOString().slice(0, 10);
  }
  return evaluatedAt.toISOString().slice(0, 13);
}

export const checkPriceAlertsFunction = inngest.createFunction(
  {
    id: "check-price-alerts",
    name: "Check active price alerts",
    triggers: [{ cron: "0 * * * 1-5" }],
    retries: 5,
    concurrency: [{ limit: 1 }],
    onFailure: async ({ error }) => {
      console.error("Scheduled price alert check exhausted its retries.", {
        error: error.message,
      });
    },
  },
  async ({ step }) => {
    const evaluatedAt = new Date(
      await step.run("capture-evaluation-time", async () =>
        new Date().toISOString(),
      ),
    );

    if (!isMarketOpenAt(evaluatedAt)) {
      return { skipped: "outside-us-market-hours" };
    }

    const alerts = await step.run("load-active-alerts", () =>
      getActiveAlertsForEvaluation(),
    );
    const symbols = [...new Set(alerts.map((alert) => alert.symbol))];
    const quotes = new Map<
      string,
      Awaited<ReturnType<typeof getStockQuote>>
    >();
    let triggeredCount = 0;

    for (let offset = 0; offset < symbols.length; offset += 10) {
      const batch = symbols.slice(offset, offset + 10);
      const batchQuotes = await Promise.all(
        batch.map(async (symbol) => ({
          symbol,
          quote: await step.run(`fetch-quote-${symbol}`, () =>
            getStockQuote(symbol),
          ),
        })),
      );
      for (const { symbol, quote } of batchQuotes) {
        quotes.set(symbol, quote);
      }
    }

    for (const symbol of symbols) {
      const quote = quotes.get(symbol);
      const currentPrice = quote?.currentPrice;
      if (currentPrice === null || currentPrice === undefined || currentPrice <= 0) {
        console.warn("Skipping price alert evaluation without a valid quote.", {
          symbol,
        });
        continue;
      }

      const matchingAlerts = alerts.filter(
        (alert) =>
          alert.symbol === symbol &&
          isEligible(alert, evaluatedAt) &&
          isTriggered(alert.condition, currentPrice, alert.targetPrice),
      );

      for (const alert of matchingAlerts) {
        const bucket = getEventBucket(alert, evaluatedAt);
        const event: AlertTriggeredEventData = {
          alertId: alert.id,
          userId: alert.userId,
          symbol: alert.symbol,
          condition: alert.condition,
          targetPrice: alert.targetPrice,
          currentPrice,
          frequency: alert.frequency,
          triggeredAt: evaluatedAt.toISOString(),
        };

        await step.run(
          `dispatch-alert-${alert.id}-${bucket.replace(/[^a-zA-Z0-9-]/g, "-")}`,
          async () => {
            await inngest.send(
              alertTriggeredEvent.create(event, {
                id: `alert-triggered-${alert.id}-${bucket}`,
              }),
            );
            await markAlertTriggered(event);
          },
        );
        triggeredCount += 1;
      }
    }

    return { checkedSymbols: symbols.length, triggeredAlerts: triggeredCount };
  },
);
