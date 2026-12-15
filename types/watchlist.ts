export interface WatchlistItem {
  symbol: string;
  company: string;
  addedAt: string;
  currentPrice: number | null;
  change: number | null;
  percentChange: number | null;
  marketCapitalization: number | null;
  currency: string | null;
  hasActiveAlert: boolean;
}

export interface WatchlistData {
  items: WatchlistItem[];
  marketDataMessage: string | null;
}
