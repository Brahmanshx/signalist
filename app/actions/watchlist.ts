"use server";

import "server-only";

import { getServerSession } from "@/lib/auth-session";
import {
  addStockToWatchlist,
  removeStockFromWatchlist,
} from "@/lib/services/watchlist";
import {
  addWatchlistEntrySchema,
  removeWatchlistEntrySchema,
} from "@/lib/validators/watchlist";
import type { WatchlistItem } from "@/types/watchlist";

type AddWatchlistActionResult =
  | {
      success: true;
      item: WatchlistItem;
      marketDataMessage: string | null;
    }
  | { success: false; message: string };

type RemoveWatchlistActionResult =
  | { success: true }
  | { success: false; message: string };

export async function addWatchlistEntryAction(
  input: unknown,
): Promise<AddWatchlistActionResult> {
  const parsed = addWatchlistEntrySchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      message: parsed.error.issues[0]?.message ?? "Enter a valid stock.",
    };
  }

  const session = await getServerSession();
  if (!session) {
    return {
      success: false,
      message: "Your session has expired. Sign in again to update your watchlist.",
    };
  }

  const result = await addStockToWatchlist(session.user.id, parsed.data);
  return { success: true, ...result };
}

export async function removeWatchlistEntryAction(
  input: unknown,
): Promise<RemoveWatchlistActionResult> {
  const parsed = removeWatchlistEntrySchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      message: parsed.error.issues[0]?.message ?? "Enter a valid stock symbol.",
    };
  }

  const session = await getServerSession();
  if (!session) {
    return {
      success: false,
      message: "Your session has expired. Sign in again to update your watchlist.",
    };
  }

  await removeStockFromWatchlist(session.user.id, parsed.data.symbol);
  return { success: true };
}
