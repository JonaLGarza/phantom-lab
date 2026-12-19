// @vitest-environment node
import { describe, expect, it } from "vitest";
import { Keypair, LAMPORTS_PER_SOL, SystemInstruction, SystemProgram } from "@solana/web3.js";
import {
  buildTransferTransaction,
  createTransferSchema,
  MAX_DEVNET_TRANSFER_SOL,
  solToLamports,
} from "../devnetTransfer";

const recipient = Keypair.generate().publicKey.toBase58();

describe("transfer schema", () => {
  const schema = createTransferSchema(2);

  it("accepts a valid address and coerces the amount from a string", () => {
    const parsed = schema.parse({ recipient, amount: "0.25" });
    expect(parsed).toEqual({ recipient, amount: 0.25 });
  });

  it("rejects invalid addresses and non-positive amounts", () => {
    const result = schema.safeParse({ recipient: "not-an-address", amount: 0 });
    expect(result.success).toBe(false);
    const codes = result.error!.issues.map((i) => i.message);
    expect(codes).toEqual(expect.arrayContaining(["invalid_address", "invalid_amount"]));
  });

  it("caps amounts at the demo maximum", () => {
    expect(schema.safeParse({ recipient, amount: MAX_DEVNET_TRANSFER_SOL + 0.1 }).success).toBe(false);
  });

  it("keeps room for the fee when the balance is low", () => {
    const low = createTransferSchema(0.5);
    expect(low.safeParse({ recipient, amount: 0.5 }).success).toBe(false);
    expect(low.safeParse({ recipient, amount: 0.49 }).success).toBe(true);
  });
});

describe("buildTransferTransaction", () => {
  it("creates one System Program transfer bound to the given blockhash", () => {
    const from = Keypair.generate().publicKey;
    const to = Keypair.generate().publicKey;
    const blockhash = Keypair.generate().publicKey.toBase58(); // any base58 32-byte value

    const tx = buildTransferTransaction({ from, to, amountSol: 0.123456789, recentBlockhash: blockhash });

    expect(tx.recentBlockhash).toBe(blockhash);
    expect(tx.feePayer?.equals(from)).toBe(true);
    expect(tx.instructions).toHaveLength(1);
    expect(tx.instructions[0].programId.equals(SystemProgram.programId)).toBe(true);

    const decoded = SystemInstruction.decodeTransfer(tx.instructions[0]);
    expect(decoded.fromPubkey.equals(from)).toBe(true);
    expect(decoded.toPubkey.equals(to)).toBe(true);
    expect(decoded.lamports).toBe(BigInt(123456789));
  });

  it("converts SOL to integer lamports", () => {
    expect(solToLamports(1)).toBe(LAMPORTS_PER_SOL);
    expect(solToLamports(0.1 + 0.2)).toBe(300_000_000);
  });
});
