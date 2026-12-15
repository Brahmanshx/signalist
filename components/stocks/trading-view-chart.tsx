"use client";

interface TradingViewChartProps {
  symbol: string;
}

export function TradingViewChart({ symbol }: TradingViewChartProps) {
  const widgetUrl = new URL("https://www.tradingview.com/widgetembed/");
  widgetUrl.search = new URLSearchParams({
    symbol,
    interval: "D",
    theme: "dark",
    style: "1",
    locale: "en",
    timezone: "Etc/UTC",
    withdateranges: "1",
    hide_side_toolbar: "0",
    allow_symbol_change: "0",
    save_image: "0",
    hideideas: "1",
  }).toString();

  return (
    <section
      aria-label={`${symbol} interactive price chart`}
      className="overflow-hidden rounded-2xl border border-border bg-surface"
    >
      <iframe
        allowFullScreen
        className="block h-[420px] w-full sm:h-[520px]"
        loading="lazy"
        referrerPolicy="strict-origin-when-cross-origin"
        src={widgetUrl.toString()}
        title={`${symbol} TradingView advanced chart`}
      />
      <p className="border-t border-border px-4 py-2 text-right text-xs text-muted-foreground">
        Charts powered by{" "}
        <a
          className="text-accent hover:underline"
          href="https://www.tradingview.com/"
          rel="noreferrer"
          target="_blank"
        >
          TradingView
        </a>
      </p>
    </section>
  );
}
