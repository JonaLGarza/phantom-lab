import type { ChainAdapter, ChainInfo } from "./types";
import { jsonRpc, solanaSlot } from "./heights";
import { ENDPOINTS } from "./endpoints";
import { base58Decode } from "../base58";

export const solanaInfo: ChainInfo = {
  id: "solana",
  name: "Solana",
  family: "solana",
  symbol: "SOL",
  heightLabel: "slot",
  rpcUrl: ENDPOINTS.solana,
  explorerAddress: (a) => `https://solscan.io/account/${a}`,
};

/** A Solana address is the base58 encoding of a 32-byte public key. */
export function isValidSolanaAddress(address: string): boolean {
  if (address.length < 32 || address.length > 44) return false;
  return base58Decode(address)?.length === 32;
}

export function createSolanaAdapter(rpcUrl = solanaInfo.rpcUrl): ChainAdapter {
  return {
    info: solanaInfo,
    getLatestHeight: () => solanaSlot(rpcUrl),
    getBalance: async (address) => (await jsonRpc<{ value: number }>(rpcUrl, "getBalance", [address])).value / 1e9,
    isValidAddress: isValidSolanaAddress,
  };
}
