import type {
  CompanyNewsItem,
  CompanyProfile,
  FinnhubQuote,
} from "@/types/stock";

export interface StockDetailsData {
  profile: CompanyProfile | null;
  quote: FinnhubQuote | null;
  news: CompanyNewsItem[];
  marketDataMessage: string | null;
  newsMessage: string | null;
}
