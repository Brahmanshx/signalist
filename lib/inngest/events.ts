import { eventType } from "inngest";
import { z } from "zod";

export const userCreatedEvent = eventType("app/user.created", {
  schema: z.object({
    userId: z.string().min(1),
    email: z.string().email(),
    name: z.string().trim().max(80),
  }),
});

const adminAnnouncementSchema = z.object({
  announcementId: z.string().regex(/^[a-f\d]{24}$/i),
  title: z.string().trim().min(3).max(140),
  body: z.string().trim().min(10).max(5_000),
});

export const adminAnnouncementPublishedEvent = eventType(
  "app/admin.announcement.published",
  { schema: adminAnnouncementSchema },
);

export const adminAnnouncementRecipientEvent = eventType(
  "app/admin.announcement.recipient",
  {
    schema: adminAnnouncementSchema.extend({
      userId: z.string().min(1),
    }),
  },
);
