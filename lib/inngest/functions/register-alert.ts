import { inngest } from "@/lib/inngest/client";
import { alertCreatedEvent } from "@/lib/inngest/alert-events";
import { registerAlert } from "@/lib/services/alerts";

export const registerAlertFunction = inngest.createFunction(
  {
    id: "register-alert",
    name: "Register price alert",
    triggers: [alertCreatedEvent],
    retries: 5,
    idempotency: "event.data.alertId",
    concurrency: [{ limit: 1, key: "event.data.userId" }],
    onFailure: async ({ error, event }) => {
      console.error("Alert registration exhausted its retries.", {
        alertId: event.data.event.data.alertId,
        error: error.message,
      });
    },
  },
  async ({ event, step }) => {
    await step.run("validate-and-persist-alert", () =>
      registerAlert(event.data),
    );
  },
);
