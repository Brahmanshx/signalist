import { z } from "zod";

export const publishAdminUpdateSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, "Enter a title with at least 3 characters")
    .max(140, "Keep the title under 140 characters")
    .refine((value) => !/[\r\n]/.test(value), "Use a single-line title"),
  body: z
    .string()
    .trim()
    .min(10, "Write at least 10 characters")
    .max(5_000, "Keep the update under 5,000 characters"),
  confirmBroadcast: z.literal(true, {
    error: "Confirm the broadcast before sending the update.",
  }),
});
