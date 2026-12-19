/**
 * Hyperliquid public market data — the venue behind Phantom Perps.
 * Read-only, no API key: https://hyperliquid.gitbook.io/hyperliquid-docs/for-developers/api/info-endpoint
 */
const env = import.meta.env as Record<string, string | undefined>;
export const HYPERLIQUID_INFO = env.VITE_HYPERLIQUID_INFO ?? "https://api.hyperliquid.xyz/info";

export const FEATURED_MARKETS = ["BTC", "ETH", "SOL", "HYPE", "BNB"] as const;

export interface PerpMeta {
  universe: { name: string; szDecimals: number; maxLeverage: number }[];
}
export interface AssetCtx {
  markPx: string;
  prevDayPx: string;
  funding: string;
  openInterest: string;
  dayNtlVlm: string;
}
export type MetaAndAssetCtxs = [PerpMeta, AssetCtx[]];

export interface Candle {
  t: number;
  c: string;
}

export interface MarketRow {
  coin: string;
  price: number;
  change24h: number;
  /** Hourly funding rate, as Hyperliquid reports it. */
  fundingHourly: number;
  /** Hourly funding × 24 × 365, the convention most perp UIs display. */
  fundingApr: number;
  openInterestUsd: number;
  volume24hUsd: number;
  maxLeverage: number;
}

export interface PricePoint {
  t: number;
  price: number;
}

async function info<T>(body: unknown): Promise<T> {
  const res = await fetch(HYPERLIQUID_INFO, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`Hyperliquid ${res.status}`);
  return res.json() as Promise<T>;
}

export const fetchMetaAndAssetCtxs = () => info<MetaAndAssetCtxs>({ type: "metaAndAssetCtxs" });

export function fetchCandles(coin: string, now = Date.now()) {
  const day = 24 * 60 * 60 * 1000;
  return info<Candle[]>({
    type: "candleSnapshot",
    req: { coin, interval: "15m", startTime: now - day, endTime: now },
  });
}

/** Joins the universe with its contexts and keeps only `coins`, in that order. */
export function toMarketRows([meta, ctxs]: MetaAndAssetCtxs, coins: readonly string[] = FEATURED_MARKETS): MarketRow[] {
  const byCoin = new Map(meta.universe.map((u, i) => [u.name, { u, ctx: ctxs[i] }]));
  return coins.flatMap((coin) => {
    const entry = byCoin.get(coin);
    if (!entry?.ctx) return [];
    const price = Number(entry.ctx.markPx);
    const prev = Number(entry.ctx.prevDayPx);
    const fundingHourly = Number(entry.ctx.funding);
    return [
      {
        coin,
        price,
        change24h: prev ? (price - prev) / prev : 0,
        fundingHourly,
        fundingApr: fundingHourly * 24 * 365,
        openInterestUsd: Number(entry.ctx.openInterest) * price,
        volume24hUsd: Number(entry.ctx.dayNtlVlm),
        maxLeverage: entry.u.maxLeverage,
      },
    ];
  });
}

export const toPricePoints = (candles: Candle[]): PricePoint[] =>
  candles.map((c) => ({ t: c.t, price: Number(c.c) })).sort((a, b) => a.t - b.t);

const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 2 });
const usdWhole = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
const usdCompact = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  notation: "compact",
  maximumFractionDigits: 1,
});

/** Price with precision that scales down for small prices. */
export function formatPrice(n: number): string {
  if (n >= 1000) return usdWhole.format(n);
  if (n >= 1) return usd.format(n);
  return `$${n.toPrecision(4)}`;
}
export const formatCompactUsd = (n: number) => usdCompact.format(n);
export const formatPercent = (n: number, digits = 2) => `${n >= 0 ? "+" : ""}${(n * 100).toFixed(digits)}%`;
