export const MARKET_INDICES = [
  {
    name: "S&P 500",
    chartSymbol: "AMEX:SPY",
    quoteSymbol: "SPY",
    proxyName: "SPDR S&P 500 ETF",
  },
  {
    name: "Nasdaq 100",
    chartSymbol: "NASDAQ:QQQ",
    quoteSymbol: "QQQ",
    proxyName: "Invesco QQQ ETF",
  },
  {
    name: "Dow Jones",
    chartSymbol: "AMEX:DIA",
    quoteSymbol: "DIA",
    proxyName: "SPDR Dow Jones Industrial Average ETF",
  },
] as const;
