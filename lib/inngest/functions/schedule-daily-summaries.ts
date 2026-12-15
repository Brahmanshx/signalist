import { inngest } from "@/lib/inngest/client";
import { dailySummaryRequestedEvent } from "@/lib/inngest/daily-summary-events";
import { getDailySummaryRecipientIds } from "@/lib/services/daily-summary";

export const scheduleDailySummariesFunction = inngest.createFunction(
  {
    id: "schedule-daily-summaries",
    name: "Schedule daily market summaries",
    triggers: [{ cron: "0 8 * * *" }],
    retries: 5,
    concurrency: [{ limit: 1 }],
    onFailure: async ({ error }) => {
      console.error("Daily summary scheduling exhausted its retries.", {
        error: error.message,
      });
    },
  },
  async ({ step }) => {
    const date = await step.run("capture-summary-date", async () =>
      new Date().toISOString().slice(0, 10),
    );
    const userIds = await step.run("load-summary-recipients", () =>
      getDailySummaryRecipientIds(),
    );

    for (let offset = 0; offset < userIds.length; offset += 50) {
      const batch = userIds.slice(offset, offset + 50);
      await Promise.all(
        batch.map((userId) =>
          step.run(`queue-summary-${userId}-${date}`, () =>
            inngest.send(
              dailySummaryRequestedEvent.create(
                { userId, date },
                { id: `daily-summary-${date}-${userId}` },
              ),
            ),
          ),
        ),
      );
    }

    return { queuedUsers: userIds.length, date };
  },
);
