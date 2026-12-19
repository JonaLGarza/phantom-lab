import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { fetchCandles, fetchMetaAndAssetCtxs, toMarketRows, toPricePoints } from "../lib/markets";

export const marketKeys = {
  all: ["markets", "hyperliquid"] as const,
  ctxs: () => [...marketKeys.all, "ctxs"] as const,
  candles: (coin: string) => [...marketKeys.all, "candles", coin] as const,
};

/**
 * One request for every perp context, polled every 5s. `select` narrows it to
 * the featured rows, so components re-render only when those rows change.
 */
export function useMarkets() {
  return useQuery({
    queryKey: marketKeys.ctxs(),
    queryFn: fetchMetaAndAssetCtxs,
    select: (data) => toMarketRows(data),
    refetchInterval: 5_000,
    staleTime: 2_000,
  });
}

/** 24h of 15-minute candles; keeps the previous chart while switching markets. */
export function useCandles(coin: string) {
  return useQuery({
    queryKey: marketKeys.candles(coin),
    queryFn: () => fetchCandles(coin),
    select: toPricePoints,
    refetchInterval: 60_000,
    placeholderData: keepPreviousData,
  });
}
