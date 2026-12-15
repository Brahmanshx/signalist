import { eventType } from "inngest";

import {
  alertCreatedEventSchema,
  alertTriggeredEventSchema,
} from "@/lib/validators/alerts";

export const alertCreatedEvent = eventType("app/alert.created", {
  schema: alertCreatedEventSchema,
});

export const alertTriggeredEvent = eventType("app/alert.triggered", {
  schema: alertTriggeredEventSchema,
});
