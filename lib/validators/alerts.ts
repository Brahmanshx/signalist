import { z } from "zod";

import {
  ALERT_CONDITIONS,
  ALERT_FREQUENCIES,
} from "@/models/alert";
import { stockSymbolSchema } from "@/lib/validators/stocks";

export const createAlertSchema = z.object({
  symbol: stockSymbolSchema,
  condition: z.enum(ALERT_CONDITIONS),
  targetPrice: z.number().finite().positive().max(1_000_000_000),
  frequency: z.enum(ALERT_FREQUENCIES),
});

export const alertIdSchema = z.string().regex(/^[a-f\d]{24}$/i);

export const alertCreatedEventSchema = createAlertSchema.extend({
  alertId: alertIdSchema,
  userId: z.string().min(1),
});

export const alertTriggeredEventSchema = z.object({
  alertId: alertIdSchema,
  userId: z.string().min(1),
  symbol: stockSymbolSchema,
  condition: z.enum(ALERT_CONDITIONS),
  targetPrice: z.number().finite().positive(),
  currentPrice: z.number().finite().positive(),
  frequency: z.enum(ALERT_FREQUENCIES),
  triggeredAt: z.iso.datetime(),
});

export type CreateAlertInput = z.infer<typeof createAlertSchema>;
export type AlertCreatedEventData = z.infer<typeof alertCreatedEventSchema>;
export type AlertTriggeredEventData = z.infer<
  typeof alertTriggeredEventSchema
>;
