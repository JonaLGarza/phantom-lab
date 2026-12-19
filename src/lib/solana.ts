import { Connection, clusterApiUrl } from "@solana/web3.js";

/** Devnet is the only cluster this site ever sends transactions to. Only the devnet panel loads this module. */
export const DEVNET_RPC =
  (import.meta.env.VITE_SOLANA_DEVNET_RPC as string | undefined) ?? clusterApiUrl("devnet");
export const devnetConnection = new Connection(DEVNET_RPC, "confirmed");
