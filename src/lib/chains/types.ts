export type ChainId = "solana" | "bitcoin" | "ethereum" | "base" | "polygon" | "bnb" | "hyperevm";
export type ChainFamily = "solana" | "bitcoin" | "evm";

export interface ChainInfo {
  id: ChainId;
  name: string;
  family: ChainFamily;
  symbol: string;
  /** Label for the chain "height": slots on Solana, blocks on EVM. */
  heightLabel: "slot" | "block";
  /** EIP-155 chain id, EVM only. */
  evmChainId?: number;
  rpcUrl: string;
  explorerAddress: (address: string) => string;
}

/**
 * The one interface the UI talks to. Adding a chain means writing an adapter,
 * not touching components — the same shape a wallet uses to grow to new networks.
 */
export interface ChainAdapter {
  info: ChainInfo;
  getLatestHeight(): Promise<number>;
  /** Balance in whole native units (SOL, BTC, ETH, POL, BNB, HYPE). */
  getBalance(address: string): Promise<number>;
  isValidAddress(address: string): boolean;
}
