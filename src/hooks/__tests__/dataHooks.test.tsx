import { afterEach, describe, expect, it, vi } from "vitest";
import { renderHook, waitFor } from "@testing-library/react";
import { createQueryWrapper } from "../../test/queryWrapper";
import { useMarkets } from "../useMarkets";

afterEach(() => vi.unstubAllGlobals());

describe("useMarkets", () => {
  it("narrows Hyperliquid contexts to the featured rows", async () => {
    const universe = ["BTC", "ETH", "SOL", "HYPE", "BNB", "DOGE"].map((name) => ({ name, szDecimals: 0, maxLeverage: 10 }));
    const ctx = { markPx: "10", prevDayPx: "8", funding: "0", openInterest: "1", dayNtlVlm: "5" };
    vi.stubGlobal("fetch", vi.fn(async () => ({ ok: true, json: async () => [{ universe }, universe.map(() => ctx)] })));
    const { wrapper } = createQueryWrapper();
    const { result } = renderHook(() => useMarkets(), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data!.map((r) => r.coin)).toEqual(["BTC", "ETH", "SOL", "HYPE", "BNB"]);
    expect(result.current.data![0].change24h).toBeCloseTo(0.25);
  });
});

describe("Solana mainnet hooks", () => {
  const rpcFetch = () =>
    vi.fn(async (_url: string, init?: RequestInit) => {
      const { method } = JSON.parse(init!.body as string);
      const result =
        method === "getEpochInfo"
          ? { absoluteSlot: 10, epoch: 2, slotIndex: 1, slotsInEpoch: 4 }
          : method === "getRecentPerformanceSamples"
            ? [{ numTransactions: 100, samplePeriodSecs: 10 }]
            : method === "getBalance"
              ? { value: 1_500_000_000 }
              : [{ signature: "abc", err: null }];
      return { ok: true, json: async () => ({ result }) };
    });
  const key = { toBase58: () => "Wallet111111111111111111111111111111111111" } as never;

  it("loads network stats, balance and signatures", async () => {
    vi.stubGlobal("fetch", rpcFetch());
    const { useNetworkStats, useSolBalance, useRecentSignatures } = await import("../useSolanaQueries");
    const { wrapper } = createQueryWrapper();
    const stats = renderHook(() => useNetworkStats(), { wrapper });
    const balance = renderHook(() => useSolBalance(key), { wrapper });
    const sigs = renderHook(() => useRecentSignatures(key), { wrapper });
    await waitFor(() => expect(stats.result.current.data).toEqual({ slot: 10, epoch: 2, epochProgress: 0.25, tps: 10 }));
    await waitFor(() => expect(balance.result.current.data).toBe(1.5));
    await waitFor(() => expect(sigs.result.current.data).toEqual([{ signature: "abc", err: null }]));
  });

  it("stays idle without a wallet", async () => {
    const { useSolBalance } = await import("../useSolanaQueries");
    const { wrapper } = createQueryWrapper();
    const { result } = renderHook(() => useSolBalance(null), { wrapper });
    expect(result.current.fetchStatus).toBe("idle");
  });
});

describe("useCandles", () => {
  it("returns sorted price points", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => ({ ok: true, json: async () => [{ t: 2, c: "3" }, { t: 1, c: "2" }] })));
    const { useCandles } = await import("../useMarkets");
    const { wrapper } = createQueryWrapper();
    const { result } = renderHook(() => useCandles("SOL"), { wrapper });
    await waitFor(() => expect(result.current.data).toEqual([{ t: 1, price: 2 }, { t: 2, price: 3 }]));
  });
});

describe("multi-chain hooks", () => {
  it("polls every registered chain and reads a balance through its adapter", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string, init?: RequestInit) => {
        if (url.includes("mempool")) return { ok: true, text: async () => "5" };
        const { method } = JSON.parse(init!.body as string);
        if (method === "getBalance") return { ok: true, json: async () => ({ result: { value: 1e9 } }) };
        return { ok: true, json: async () => ({ result: method === "getSlot" ? 7 : "0x2" }) };
      }),
    );
    const { useChainHeights, useChainBalance } = await import("../useMultiChain");
    const { wrapper } = createQueryWrapper();
    const heights = renderHook(() => useChainHeights(), { wrapper });
    await waitFor(() => expect(heights.result.current.every((c) => c.height !== undefined)).toBe(true));
    expect(heights.result.current.find((c) => c.info.id === "solana")?.height).toBe(7);
    const balance = renderHook(() => useChainBalance("solana", "11111111111111111111111111111111"), { wrapper });
    await waitFor(() => expect(balance.result.current.data).toBe(1));
    const invalid = renderHook(() => useChainBalance("solana", "not-valid"), { wrapper });
    expect(invalid.result.current.fetchStatus).toBe("idle");
  });
});
