import type { ChainAdapter, ChainId } from "./types";
import { createSolanaAdapter } from "./solana";
import { createEvmAdapter, evmChains } from "./evm";
import { createBitcoinAdapter } from "./bitcoin";

export * from "./types";
export { evmChains, toHexChainId } from "./evm";

/** Registry of every supported chain, in display order. */
export const adapters: ChainAdapter[] = [
  createSolanaAdapter(),
  createBitcoinAdapter(),
  ...evmChains.map(createEvmAdapter),
];

export const getAdapter = (id: ChainId): ChainAdapter => {
  const adapter = adapters.find((a) => a.info.id === id);
  if (!adapter) throw new Error(`Unsupported chain: ${id}`);
  return adapter;
};

export const getEvmChainByNumericId = (numericId: number) =>
  adapters.find((a) => a.info.evmChainId === numericId)?.info;
