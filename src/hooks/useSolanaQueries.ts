import { useMutation, useQuery } from "@tanstack/react-query";
import type { PublicKey } from "@solana/web3.js";
import { ENDPOINTS } from "../lib/chains/endpoints";
import { jsonRpc } from "../lib/chains/heights";

// Plain JSON-RPC: reading mainnet needs no @solana/web3.js, which keeps the Lab light.
const LAMPORTS_PER_SOL = 1_000_000_000;
const rpc = <T>(method: string, params: unknown[] = []) => jsonRpc<T>(ENDPOINTS.solana, method, params);

export const solanaKeys = {
  all: ["solana"] as const,
  network: () => [...solanaKeys.all, "network"] as const,
  balance: (address: string) => [...solanaKeys.all, "balance", address] as const,
  signatures: (address: string) => [...solanaKeys.all, "signatures", address] as const,
};

export interface NetworkStats {
  slot: number;
  epoch: number;
  epochProgress: number;
  tps: number;
}

interface EpochInfo {
  absoluteSlot: number;
  epoch: number;
  slotIndex: number;
  slotsInEpoch: number;
}
interface PerfSample {
  numTransactions: number;
  samplePeriodSecs: number;
}
export interface SignatureInfo {
  signature: string;
  err: unknown;
}

/** Pure: averages TPS over the sampled periods. */
export function toNetworkStats(epochInfo: EpochInfo, samples: PerfSample[]): NetworkStats {
  const totalTx = samples.reduce((acc, s) => acc + s.numTransactions, 0);
  const totalSecs = samples.reduce((acc, s) => acc + s.samplePeriodSecs, 0);
  return {
    slot: epochInfo.absoluteSlot,
    epoch: epochInfo.epoch,
    epochProgress: epochInfo.slotIndex / epochInfo.slotsInEpoch,
    tps: totalSecs ? Math.round(totalTx / totalSecs) : 0,
  };
}

/** Live network stats, polled every 10s (paused while the tab is hidden). */
export function useNetworkStats() {
  return useQuery({
    queryKey: solanaKeys.network(),
    queryFn: async () => {
      const [epochInfo, samples] = await Promise.all([
        rpc<EpochInfo>("getEpochInfo"),
        rpc<PerfSample[]>("getRecentPerformanceSamples", [5]),
      ]);
      return toNetworkStats(epochInfo, samples);
    },
    refetchInterval: 10_000,
    staleTime: 5_000,
  });
}

/** SOL balance for the connected wallet. */
export function useSolBalance(publicKey: PublicKey | null) {
  const address = publicKey?.toBase58() ?? "";
  return useQuery({
    queryKey: solanaKeys.balance(address),
    queryFn: async () => (await rpc<{ value: number }>("getBalance", [address])).value / LAMPORTS_PER_SOL,
    enabled: !!publicKey,
    refetchInterval: 30_000,
  });
}

/** Most recent transaction signatures for the connected wallet. */
export function useRecentSignatures(publicKey: PublicKey | null, limit = 5) {
  const address = publicKey?.toBase58() ?? "";
  return useQuery({
    queryKey: solanaKeys.signatures(address),
    queryFn: () => rpc<SignatureInfo[]>("getSignaturesForAddress", [address, { limit }]),
    enabled: !!publicKey,
  });
}

/** Sign-in-style message signing, modelled as a mutation. */
export function useSignMessage(sign: (message: string) => Promise<Uint8Array>) {
  return useMutation({ mutationFn: sign });
}
