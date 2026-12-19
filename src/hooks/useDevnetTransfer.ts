import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { LAMPORTS_PER_SOL, PublicKey } from "@solana/web3.js";
import { devnetConnection } from "../lib/solana";
import type { PhantomProvider } from "../lib/phantom";
import { buildTransferTransaction, type TransferInput } from "../lib/devnetTransfer";

export type TransferStage = "idle" | "signing" | "sending" | "confirming" | "confirmed";

export const devnetKeys = {
  balance: (address: string) => ["solana", "devnet", "balance", address] as const,
};

export function useDevnetBalance(publicKey: PublicKey | null) {
  const address = publicKey?.toBase58() ?? "";
  return useQuery({
    queryKey: devnetKeys.balance(address),
    queryFn: async () => (await devnetConnection.getBalance(publicKey!)) / LAMPORTS_PER_SOL,
    enabled: !!publicKey,
  });
}

/** Faucet: 1 devnet SOL (the public faucet is rate-limited). */
export function useDevnetAirdrop(publicKey: PublicKey | null) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      const signature = await devnetConnection.requestAirdrop(publicKey!, LAMPORTS_PER_SOL);
      const latest = await devnetConnection.getLatestBlockhash();
      await devnetConnection.confirmTransaction({ signature, ...latest }, "confirmed");
      return signature;
    },
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: devnetKeys.balance(publicKey?.toBase58() ?? "") }),
  });
}

/**
 * Sign with Phantom, submit to devnet ourselves, confirm. The balance is
 * updated optimistically and rolled back if anything fails.
 *
 * We call signTransaction (not signAndSendTransaction) so this app decides the
 * cluster: the transaction carries a devnet blockhash, which mainnet rejects.
 */
export function useDevnetTransfer(provider: PhantomProvider | undefined, publicKey: PublicKey | null) {
  const queryClient = useQueryClient();
  const [stage, setStage] = useState<TransferStage>("idle");
  const key = devnetKeys.balance(publicKey?.toBase58() ?? "");

  const mutation = useMutation({
    mutationFn: async ({ recipient, amount }: TransferInput) => {
      if (!provider || !publicKey) throw new Error("Wallet not connected");
      const latest = await devnetConnection.getLatestBlockhash();
      const tx = buildTransferTransaction({
        from: publicKey,
        to: new PublicKey(recipient),
        amountSol: amount,
        recentBlockhash: latest.blockhash,
      });

      setStage("signing");
      const signed = await provider.signTransaction(tx);

      setStage("sending");
      const signature = await devnetConnection.sendRawTransaction(signed.serialize());

      setStage("confirming");
      const { value } = await devnetConnection.confirmTransaction({ signature, ...latest }, "confirmed");
      if (value.err) throw new Error(`Transaction failed: ${JSON.stringify(value.err)}`);

      setStage("confirmed");
      return signature;
    },
    onMutate: async ({ amount, recipient }) => {
      await queryClient.cancelQueries({ queryKey: key });
      const previous = queryClient.getQueryData<number>(key);
      if (previous !== undefined && recipient !== publicKey?.toBase58()) {
        queryClient.setQueryData<number>(key, previous - amount);
      }
      return { previous };
    },
    onError: (_err, _vars, context) => {
      setStage("idle");
      if (context?.previous !== undefined) queryClient.setQueryData(key, context.previous);
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: key }),
  });

  const reset = () => {
    setStage("idle");
    mutation.reset();
  };

  return { ...mutation, stage, reset };
}
