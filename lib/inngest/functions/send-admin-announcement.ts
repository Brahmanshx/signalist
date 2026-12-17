import { inngest } from "@/lib/inngest/client";
import {
  adminAnnouncementPublishedEvent,
  adminAnnouncementRecipientEvent,
} from "@/lib/inngest/events";
import { getAdminUpdateRecipientIds } from "@/lib/services/admin-updates";

export const sendAdminAnnouncementFunction = inngest.createFunction(
  {
    id: "send-admin-announcement",
    name: "Queue admin announcement emails",
    triggers: [adminAnnouncementPublishedEvent],
    retries: 5,
    idempotency: "event.data.announcementId",
    concurrency: [{ limit: 1 }],
    onFailure: async ({ error, event }) => {
      console.error("Admin announcement fan-out exhausted its retries.", {
        announcementId: event.data.event.data.announcementId,
        error: error.message,
      });
    },
  },
  async ({ event, step }) => {
    const userIds = await step.run("load-opted-in-recipients", () =>
      getAdminUpdateRecipientIds(),
    );

    for (let offset = 0; offset < userIds.length; offset += 50) {
      const batch = userIds.slice(offset, offset + 50);
      await step.run(`queue-recipient-batch-${offset}`, () =>
        inngest.send(
          batch.map((userId) =>
            adminAnnouncementRecipientEvent.create(
              {
                ...event.data,
                userId,
              },
              {
                id: `admin-update-${event.data.announcementId}-${userId}`,
              },
            ),
          ),
        ),
      );
    }

    return { queuedRecipients: userIds.length };
  },
);
