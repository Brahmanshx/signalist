import { inngest } from "@/lib/inngest/client";
import { userCreatedEvent } from "@/lib/inngest/events";
import { sendWelcomeEmail } from "@/lib/services/email";
import { generateWelcomeEmailBody } from "@/lib/services/welcome-email";

export const sendWelcomeEmailFunction = inngest.createFunction(
  {
    id: "send-welcome-email",
    name: "Send welcome email",
    triggers: [userCreatedEvent],
    retries: 5,
    idempotency: "event.data.userId",
    concurrency: [{ limit: 1, key: "event.data.userId" }],
    onFailure: async ({ error, event }) => {
      console.error("Welcome email workflow exhausted its retries.", {
        runId: event.data.run_id,
        error: error.message,
      });
    },
  },
  async ({ event, step }) => {
    const body = await step.run("generate-welcome-message", () =>
      generateWelcomeEmailBody(),
    );

    await step.run("send-welcome-email", () =>
      sendWelcomeEmail(
        { email: event.data.email, name: event.data.name },
        body,
      ),
    );
  },
);
