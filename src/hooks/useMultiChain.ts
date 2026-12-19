import { useQueries, useQuery } from "@tanstack/react-query";
import { adapters, getAdapter, type ChainId } from "../lib/chains";

export const chainKeys = {
  height: (id: ChainId) => ["chain", id, "height"] as const,
  balance: (id: ChainId, address: string) => ["chain", id, "balance", address] as const,
};

/** Latest slot/block for every registered chain, polled in parallel. */
export function useChainHeights() {
  return useQueries({
    queries: adapters.map((adapter) => ({
      queryKey: chainKeys.height(adapter.info.id),
      queryFn: () => adapter.getLatestHeight(),
      refetchInterval: 12_000,
      staleTime: 6_000,
    })),
    combine: (results) =>
      results.map((r, i) => ({
        info: adapters[i].info,
        height: r.data,
        isPending: r.isPending,
        isError: r.isError,
      })),
  });
}

/** Native balance of an address on any registered chain. */
export function useChainBalance(id: ChainId | null, address: string | null) {
  return useQuery({
    queryKey: chainKeys.balance(id ?? "solana", address ?? ""),
    queryFn: () => getAdapter(id!).getBalance(address!),
    enabled: !!id && !!address && getAdapter(id).isValidAddress(address),
    refetchInterval: 30_000,
  });
}
