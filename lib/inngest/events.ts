import { eventType } from "inngest";
import { z } from "zod";

export const userCreatedEvent = eventType("app/user.created", {
  schema: z.object({
    userId: z.string().min(1),
    email: z.string().email(),
    name: z.string().trim().max(80),
  }),
});
