// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";
import { Keypair } from "@solana/web3.js";
import { base58Decode } from "../base58";
import { createSolanaAdapter, isValidSolanaAddress } from "../chains/solana";
import { createBitcoinAdapter } from "../chains/bitcoin";
import { createEvmAdapter, evmChains } from "../chains/evm";

afterEach(() => vi.unstubAllGlobals());

describe("base58", () => {
  it("round-trips real Solana public keys", () => {
    for (let i = 0; i < 20; i++) {
      const key = Keypair.generate().publicKey;
      expect(Array.from(base58Decode(key.toBase58())!)).toEqual(Array.from(key.toBytes()));
    }
  });

  it("keeps leading zero bytes and rejects invalid characters", () => {
    expect(Array.from(base58Decode("11")!)).toEqual([0, 0]);
    expect(base58Decode("0OIl")).toBeNull();
    expect(base58Decode("")).toBeNull();
  });

  it("validates Solana addresses without @solana/web3.js", () => {
    expect(isValidSolanaAddress("11111111111111111111111111111111")).toBe(true); // System Program
    expect(isValidSolanaAddress(Keypair.generate().publicKey.toBase58())).toBe(true);
    expect(isValidSolanaAddress("0xd8dA6BF26964aF9D7eEd9e03E53415D37aA96045")).toBe(false);
    expect(isValidSolanaAddress("1111111111111111111111111111111")).toBe(false); // 31 bytes
  });
});

describe("adapters over HTTP", () => {
  it("Solana: reads balance in SOL", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => ({ ok: true, json: async () => ({ result: { value: 2_500_000_000 } }) })));
    await expect(createSolanaAdapter("https://rpc.example").getBalance("x")).resolves.toBe(2.5);
  });

  it("Bitcoin: reads tip height and balance", async () => {
    const fetch = vi.fn(async (url: string) =>
      url.endsWith("/blocks/tip/height")
        ? { ok: true, text: async () => "900001" }
        : {
            ok: true,
            json: async () => ({
              chain_stats: { funded_txo_sum: 2e8, spent_txo_sum: 5e7 },
              mempool_stats: { funded_txo_sum: 0, spent_txo_sum: 0 },
            }),
          },
    );
    vi.stubGlobal("fetch", fetch);
    const btc = createBitcoinAdapter("https://api.example");
    await expect(btc.getLatestHeight()).resolves.toBe(900001);
    await expect(btc.getBalance("bc1q")).resolves.toBe(1.5);
  });

  it("Bitcoin: surfaces API errors", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => ({ ok: false, status: 400, statusText: "Bad Request" })));
    await expect(createBitcoinAdapter("https://api.example").getBalance("bad")).rejects.toThrow("400");
  });

  it("EVM: reads block numbers over JSON-RPC and rejects non-EVM chains", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => ({ ok: true, json: async () => ({ result: "0x10" }) })));
    await expect(createEvmAdapter(evmChains[0]).getLatestHeight()).resolves.toBe(16);
    expect(() => createEvmAdapter({ ...evmChains[0], family: "solana" })).toThrow(/not an EVM chain/);
  });
});
