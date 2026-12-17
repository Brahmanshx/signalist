import { MARKET_INDICES } from "@/lib/market-indices";

type IndexChartProps = (typeof MARKET_INDICES)[number];

export function IndexChart({
  name,
  chartSymbol,
  quoteSymbol,
}: IndexChartProps) {
  const widgetUrl = new URL("https://www.tradingview.com/widgetembed/");
  widgetUrl.search = new URLSearchParams({
    symbol: chartSymbol,
    interval: "D",
    theme: "dark",
    style: "1",
    locale: "en",
    timezone: "Etc/UTC",
    withdateranges: "0",
    hide_side_toolbar: "1",
    allow_symbol_change: "0",
    save_image: "0",
    hideideas: "1",
    backgroundColor: "rgba(17,21,29,1)",
    studies: "[]",
  }).toString();

  return (
    <article className="overflow-hidden rounded-2xl border border-border bg-surface">
      <h3 className="px-4 pt-4 text-sm font-semibold">{name}</h3>
      <iframe
        className="block h-[280px] w-full"
        loading="lazy"
        referrerPolicy="strict-origin-when-cross-origin"
        src={widgetUrl.toString()}
        title={`${name} daily chart using ${quoteSymbol} ETF proxy`}
      />
      <p className="border-t border-border px-4 py-2 text-right text-xs text-muted-foreground">
        {quoteSymbol} index proxy · charts by{" "}
        <a
          className="text-positive hover:underline"
          href="https://www.tradingview.com/"
          rel="noreferrer"
          target="_blank"
        >
          TradingView
        </a>
      </p>
    </article>
  );
}
