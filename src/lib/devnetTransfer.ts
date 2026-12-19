import { LAMPORTS_PER_SOL, PublicKey, SystemProgram, Transaction } from "@solana/web3.js";
import * as z from "zod";
import { isValidSolanaAddress } from "./chains/solana";

/** Hard cap so the demo can never be used for meaningful amounts. */
export const MAX_DEVNET_TRANSFER_SOL = 1;
/** Leave room for the network fee (5,000 lamports per signature, rounded up). */
export const FEE_BUFFER_SOL = 0.00001;

export function createTransferSchema(balanceSol: number) {
  const max = Math.min(MAX_DEVNET_TRANSFER_SOL, Math.max(0, balanceSol - FEE_BUFFER_SOL));
  return z.object({
    recipient: z.string().trim().refine(isValidSolanaAddress, { message: "invalid_address" }),
    amount: z.coerce
      .number({ message: "invalid_amount" })
      .positive({ message: "invalid_amount" })
      .max(max, { message: "insufficient_or_over_cap" }),
  });
}

export type TransferInput = z.output<ReturnType<typeof createTransferSchema>>;
export type TransferFormValues = z.input<ReturnType<typeof createTransferSchema>>;

export const solToLamports = (sol: number) => Math.round(sol * LAMPORTS_PER_SOL);

/** Builds an unsigned SOL transfer bound to a devnet blockhash. */
export function buildTransferTransaction(params: {
  from: PublicKey;
  to: PublicKey;
  amountSol: number;
  recentBlockhash: string;
}): Transaction {
  const { from, to, amountSol, recentBlockhash } = params;
  return new Transaction({ feePayer: from, recentBlockhash }).add(
    SystemProgram.transfer({ fromPubkey: from, toPubkey: to, lamports: solToLamports(amountSol) }),
  );
}

export const devnetExplorerTx = (signature: string) =>
  `https://explorer.solana.com/tx/${signature}?cluster=devnet`;
