import { z } from "zod";

export const stockSearchQuerySchema = z.object({
  query: z.string().trim().min(2, "Enter at least two characters").max(64),
});

export const stockSymbolSchema = z
  .string()
  .trim()
  .min(1, "A stock symbol is required")
  .max(32)
  .regex(/^[A-Za-z0-9.:/-]+$/, "The stock symbol contains unsupported characters");

export const newsDateSchema = z.iso.date();
