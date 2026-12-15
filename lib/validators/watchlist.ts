import { z } from "zod";

import { stockSymbolSchema } from "@/lib/validators/stocks";

export const addWatchlistEntrySchema = z.object({
  symbol: stockSymbolSchema,
  company: z.string().trim().min(1, "A company name is required").max(200),
});

export const removeWatchlistEntrySchema = z.object({
  symbol: stockSymbolSchema,
});
