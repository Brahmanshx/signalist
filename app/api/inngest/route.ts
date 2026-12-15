import { serve } from "inngest/next";

import { getEnv } from "@/lib/env";
import { checkPriceAlertsFunction } from "@/lib/inngest/functions/check-price-alerts";
import { registerAlertFunction } from "@/lib/inngest/functions/register-alert";
import { sendAlertNotificationFunction } from "@/lib/inngest/functions/send-alert-notification";
import { inngest } from "@/lib/inngest/client";
import { sendWelcomeEmailFunction } from "@/lib/inngest/functions/send-welcome-email";

export const maxDuration = 60;

const handlers = serve({
  client: inngest,
  functions: [
    sendWelcomeEmailFunction,
    registerAlertFunction,
    checkPriceAlertsFunction,
    sendAlertNotificationFunction,
  ],
});

function requireProductionInngestConfiguration(): void {
  const env = getEnv();
  if (
    process.env.NODE_ENV === "production" &&
    (!env.INNGEST_EVENT_KEY || !env.INNGEST_SIGNING_KEY)
  ) {
    throw new Error(
      "INNGEST_EVENT_KEY and INNGEST_SIGNING_KEY are required in production",
    );
  }
}

function withProductionConfiguration(
  handler: typeof handlers.GET,
): typeof handlers.GET {
  return (request, context) => {
    requireProductionInngestConfiguration();
    return handler(request, context);
  };
}

export const GET = withProductionConfiguration(handlers.GET);
export const POST = withProductionConfiguration(handlers.POST);
export const PUT = withProductionConfiguration(handlers.PUT);
