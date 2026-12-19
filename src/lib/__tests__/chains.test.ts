// @vitest-environment node
import { describe, expect, it } from "vitest";
import { adapters, getAdapter, getEvmChainByNumericId, toHexChainId } from "../chains";

const SOL_ADDR = "7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU";
const EVM_ADDR = "0xd8dA6BF26964aF9D7eEd9e03E53415D37aA96045";

describe("chain registry", () => {
  it("registers Solana, Bitcoin and five EVM chains behind one interface", () => {
    expect(adapters.map((a) => a.info.id)).toEqual([
      "solana",
      "bitcoin",
      "ethereum",
      "base",
      "polygon",
      "bnb",
      "hyperevm",
    ]);
    for (const a of adapters) {
      expect(typeof a.getLatestHeight).toBe("function");
      expect(typeof a.getBalance).toBe("function");
    }
  });

  it("validates addresses per chain family", () => {
    expect(getAdapter("solana").isValidAddress(SOL_ADDR)).toBe(true);
    expect(getAdapter("solana").isValidAddress(EVM_ADDR)).toBe(false);
    expect(getAdapter("base").isValidAddress(EVM_ADDR)).toBe(true);
    expect(getAdapter("base").isValidAddress(SOL_ADDR)).toBe(false);
    expect(getAdapter("ethereum").isValidAddress("0x123")).toBe(false);
    expect(getAdapter("bitcoin").isValidAddress("bc1qw508d6qejxtdg4y5r3zarvary0c5xw7kv8f3t4")).toBe(true);
    expect(getAdapter("bitcoin").isValidAddress(EVM_ADDR)).toBe(false);
  });

  it("maps EIP-155 ids both ways", () => {
    expect(toHexChainId(8453)).toBe("0x2105");
    expect(getEvmChainByNumericId(137)?.id).toBe("polygon");
    expect(getEvmChainByNumericId(56)?.id).toBe("bnb");
    expect(getEvmChainByNumericId(999)?.id).toBe("hyperevm");
    expect(getEvmChainByNumericId(999999)).toBeUndefined();
  });

  it("throws for unknown chains", () => {
    // @ts-expect-error testing a runtime guard
    expect(() => getAdapter("dogecoin")).toThrow(/Unsupported chain/);
  });
});
