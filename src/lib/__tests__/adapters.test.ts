// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";
import { JsonRpcProvider } from "ethers";
import { Keypair } from "@solana/web3.js";
import { base58Decode } from "../base58";
import { createSolanaAdapter, isValidSolanaAddress } from "../chains/solana";
import { createBitcoinAdapter } from "../chains/bitcoin";
import { createEvmAdapter, evmChains } from "../chains/evm";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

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

  it("EVM: reads balance in native units and validates addresses", async () => {
    const getBalance = vi.spyOn(JsonRpcProvider.prototype, "getBalance").mockResolvedValue(1_500_000_000_000_000_000n);
    const eth = createEvmAdapter(evmChains[0]);
    await expect(eth.getBalance("0xd8dA6BF26964aF9D7eEd9e03E53415D37aA96045")).resolves.toBe(1.5);
    await eth.getBalance("0xd8dA6BF26964aF9D7eEd9e03E53415D37aA96045");
    expect(getBalance).toHaveBeenCalledTimes(2);
    expect(eth.isValidAddress("0xd8dA6BF26964aF9D7eEd9e03E53415D37aA96045")).toBe(true);
    expect(eth.isValidAddress("0x123")).toBe(false);
  });
});

describe("explorer links", () => {
  it("builds an address URL on each chain's explorer", () => {
    const expected: Record<string, string> = {
      ethereum: "https://etherscan.io/address/0xabc",
      base: "https://basescan.org/address/0xabc",
      polygon: "https://polygonscan.com/address/0xabc",
      bnb: "https://bscscan.com/address/0xabc",
      hyperevm: "https://hyperevmscan.io/address/0xabc",
    };
    for (const chain of evmChains) expect(chain.explorerAddress("0xabc")).toBe(expected[chain.id]);
    expect(createSolanaAdapter().info.explorerAddress("abc")).toBe("https://solscan.io/account/abc");
  });
});
