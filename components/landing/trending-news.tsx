import { ArrowUpRight } from "lucide-react";

import { getTrendingMarketNews } from "@/lib/services/market-overview";

function formatNewsDate(timestamp: number): string {
  return new Intl.DateTimeFormat("en-US", {
    dateStyle: "medium",
    timeZone: "UTC",
  }).format(new Date(timestamp * 1_000));
}

export async function TrendingNews() {
  const { news, error } = await getTrendingMarketNews();

  return (
    <section
      aria-labelledby="trending-news-heading"
      className="rounded-2xl border border-border bg-surface p-5 sm:p-6"
    >
      <div className="flex items-end justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-positive">Across the markets</p>
          <h2
            className="mt-1 text-xl font-semibold tracking-tight"
            id="trending-news-heading"
          >
            Trending market news
          </h2>
        </div>
        <span className="hidden text-xs text-muted-foreground sm:inline">
          Latest headlines
        </span>
      </div>

      {error ? (
        <p
          className="mt-5 rounded-lg border border-border bg-background px-4 py-3 text-sm leading-relaxed text-muted-foreground"
          role="status"
        >
          {error}
        </p>
      ) : news.length === 0 ? (
        <p className="mt-5 rounded-lg border border-border bg-background px-4 py-3 text-sm text-muted-foreground">
          No market headlines are available right now.
        </p>
      ) : (
        <ul className="mt-4 divide-y divide-border">
          {news.slice(0, 6).map((article) => (
            <li className="py-4 first:pt-0 last:pb-0" key={article.id}>
              <p className="text-xs text-muted-foreground">
                {article.source} · {formatNewsDate(article.datetime)}
              </p>
              <h3 className="mt-2 leading-snug">
                <a
                  className="group inline-flex items-start gap-1.5 font-medium transition-colors hover:text-positive"
                  href={article.url}
                  rel="noreferrer"
                  target="_blank"
                >
                  {article.headline}
                  <ArrowUpRight
                    aria-hidden="true"
                    className="mt-0.5 size-4 shrink-0 text-muted-foreground transition-colors group-hover:text-positive"
                  />
                </a>
              </h3>
              {article.summary && (
                <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-muted-foreground">
                  {article.summary}
                </p>
              )}
            </li>
          ))}
        </ul>
      )}
      <p className="mt-5 border-t border-border pt-3 text-xs text-muted-foreground">
        News provided by Finnhub. Headlines are for informational purposes.
      </p>
    </section>
  );
}
