/** Public endpoints, overridable per chain with VITE_* env vars. No library imports. */
const env = import.meta.env as Record<string, string | undefined>;

export const ENDPOINTS = {
  solana: env.VITE_SOLANA_RPC ?? "https://solana-rpc.publicnode.com",
  bitcoin: env.VITE_BITCOIN_API ?? "https://mempool.space/api",
  ethereum: env.VITE_ETHEREUM_RPC ?? "https://ethereum-rpc.publicnode.com",
  base: env.VITE_BASE_RPC ?? "https://base-rpc.publicnode.com",
  polygon: env.VITE_POLYGON_RPC ?? "https://polygon-bor-rpc.publicnode.com",
  bnb: env.VITE_BNB_RPC ?? "https://bsc-rpc.publicnode.com",
  hyperevm: env.VITE_HYPEREVM_RPC ?? "https://hyperliquid-rpc.publicnode.com",
} as const;

export type EndpointChain = keyof typeof ENDPOINTS;
