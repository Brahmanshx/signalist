import mongoose, { type HydratedDocument } from "mongoose";

const { Schema } = mongoose;

export interface WatchlistFields {
  userId: string;
  symbol: string;
  company: string;
  addedAt: Date;
}

const watchlistSchema = new Schema<WatchlistFields>(
  {
    userId: { type: String, required: true, trim: true },
    symbol: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
      maxlength: 32,
    },
    company: { type: String, required: true, trim: true, maxlength: 200 },
    addedAt: { type: Date, required: true, default: Date.now, immutable: true },
  },
  {
    collection: "watchlists",
    versionKey: false,
  },
);

watchlistSchema.index(
  { userId: 1, symbol: 1 },
  { unique: true, name: "watchlist_user_symbol_unique" },
);
watchlistSchema.index(
  { userId: 1, addedAt: -1 },
  { name: "watchlist_user_added_at" },
);

export type WatchlistDocument = HydratedDocument<WatchlistFields>;

export const Watchlist =
  mongoose.models.Watchlist ?? mongoose.model<WatchlistFields>("Watchlist", watchlistSchema);
