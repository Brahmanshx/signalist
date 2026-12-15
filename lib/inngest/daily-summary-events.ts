import { eventType } from "inngest";
import { z } from "zod";

export const dailySummaryRequestedEvent = eventType(
  "app/daily-summary.requested",
  {
    schema: z.object({
      userId: z.string().min(1),
      date: z.iso.date(),
    }),
  },
);
