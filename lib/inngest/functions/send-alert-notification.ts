import { inngest } from "@/lib/inngest/client";
import { alertTriggeredEvent } from "@/lib/inngest/alert-events";
import {
  createPriceAlertNotification,
  getAlertRecipientEmail,
} from "@/lib/services/alerts";
import { sendPriceAlertEmail } from "@/lib/services/email";

export const sendAlertNotificationFunction = inngest.createFunction(
  {
    id: "send-alert-notification",
    name: "Send price alert notification",
    triggers: [alertTriggeredEvent],
    retries: 5,
    idempotency: "event.data.alertId + '-' + event.data.triggeredAt",
    concurrency: [{ limit: 5, key: "event.data.userId" }],
    onFailure: async ({ error, event }) => {
      console.error("Price alert notification exhausted its retries.", {
        alertId: event.data.event.data.alertId,
        error: error.message,
      });
    },
  },
  async ({ event, step }) => {
    const alert = event.data;
    await step.run("create-in-app-notification", () =>
      createPriceAlertNotification(alert),
    );

    const email = await step.run("load-alert-recipient", () =>
      getAlertRecipientEmail(alert.userId),
    );

    await step.run("send-price-alert-email", () =>
      sendPriceAlertEmail({
        email,
        symbol: alert.symbol,
        condition: alert.condition,
        targetPrice: alert.targetPrice,
        currentPrice: alert.currentPrice,
      }),
    );
  },
);
