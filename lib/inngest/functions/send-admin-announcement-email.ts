import { inngest } from "@/lib/inngest/client";
import { adminAnnouncementRecipientEvent } from "@/lib/inngest/events";
import { getAdminUpdateRecipientEmail } from "@/lib/services/admin-updates";
import { sendAdminUpdateEmail } from "@/lib/services/email";

export const sendAdminAnnouncementEmailFunction = inngest.createFunction(
  {
    id: "send-admin-announcement-email",
    name: "Send admin announcement email",
    triggers: [adminAnnouncementRecipientEvent],
    retries: 5,
    idempotency: "event.data.announcementId + '-' + event.data.userId",
    concurrency: [
      { limit: 10 },
      { limit: 1, key: "event.data.userId" },
    ],
    onFailure: async ({ error, event }) => {
      console.error("Admin announcement email exhausted its retries.", {
        announcementId: event.data.event.data.announcementId,
        userId: event.data.event.data.userId,
        error: error.message,
      });
    },
  },
  async ({ event, step }) => {
    const email = await step.run("load-current-opted-in-recipient", () =>
      getAdminUpdateRecipientEmail(event.data.userId),
    );
    if (!email) {
      return { skipped: "email-preference-disabled" };
    }

    await step.run("send-admin-announcement-email", () =>
      sendAdminUpdateEmail({
        email,
        title: event.data.title,
        body: event.data.body,
      }),
    );

    return { sent: true };
  },
);
