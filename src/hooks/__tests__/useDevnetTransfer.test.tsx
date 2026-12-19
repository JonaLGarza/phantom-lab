import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, renderHook, waitFor } from "@testing-library/react";
import { createQueryWrapper } from "../../test/queryWrapper";

const conn = vi.hoisted(() => ({
  getLatestBlockhash: vi.fn(),
  sendRawTransaction: vi.fn(),
  confirmTransaction: vi.fn(),
  getBalance: vi.fn(),
  requestAirdrop: vi.fn(),
}));
vi.mock("../../lib/solana", () => ({ devnetConnection: conn }));
// Transaction building is covered in lib/__tests__/devnetTransfer.test.ts (node env, decoded
// instruction). Here we test the hook's flow; jsdom's Uint8Array realm trips web3.js internals.
vi.mock("../../lib/devnetTransfer", () => ({ buildTransferTransaction: vi.fn(() => ({ unsigned: true })) }));
vi.mock("@solana/web3.js", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@solana/web3.js")>()),
  PublicKey: class {
    constructor(private value: string) {}
    toBase58() {
      return this.value;
    }
  },
}));

import { devnetKeys, useDevnetAirdrop, useDevnetBalance, useDevnetTransfer } from "../useDevnetTransfer";

const owner = { toBase58: () => "Owner1111111111111111111111111111111111111" } as never as import("@solana/web3.js").PublicKey;
const to = "Dest11111111111111111111111111111111111111";
const blockhash = "Hash11111111111111111111111111111111111111";

const provider = () => ({
  signTransaction: vi.fn(async <T,>(tx: T) => ({ ...tx, serialize: () => new Uint8Array([1, 2, 3]) }) as T),
});

describe("useDevnetTransfer", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    conn.getLatestBlockhash.mockResolvedValue({ blockhash, lastValidBlockHeight: 100 });
    conn.sendRawTransaction.mockResolvedValue("sig123");
    conn.confirmTransaction.mockResolvedValue({ value: { err: null } });
  });

  it("signs with Phantom, submits to devnet and reports each stage", async () => {
    const { client, wrapper } = createQueryWrapper();
    client.setQueryData(devnetKeys.balance(owner.toBase58()), 2);
    const p = provider();
    const { result } = renderHook(() => useDevnetTransfer(p as never, owner), { wrapper });

    await act(async () => {
      await result.current.mutateAsync({ recipient: to, amount: 0.5 });
    });

    expect(p.signTransaction).toHaveBeenCalledTimes(1);
    expect(conn.sendRawTransaction).toHaveBeenCalledWith(new Uint8Array([1, 2, 3]));
    expect(conn.confirmTransaction).toHaveBeenCalledWith(
      { signature: "sig123", blockhash, lastValidBlockHeight: 100 },
      "confirmed",
    );
    expect(result.current.stage).toBe("confirmed");
    expect(result.current.data).toBe("sig123");
  });

  it("updates the balance optimistically and rolls back on failure", async () => {
    const { client, wrapper } = createQueryWrapper();
    const key = devnetKeys.balance(owner.toBase58());
    client.setQueryData(key, 2);
    let rejectSign!: (e: Error) => void;
    const p = { signTransaction: vi.fn(() => new Promise((_, reject) => (rejectSign = reject))) };
    const { result } = renderHook(() => useDevnetTransfer(p as never, owner), { wrapper });

    act(() => result.current.mutate({ recipient: to, amount: 0.5 }));
    await waitFor(() => expect(client.getQueryData(key)).toBe(1.5));

    await act(async () => rejectSign(new Error("User rejected the request.")));
    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(client.getQueryData(key)).toBe(2);
    expect(result.current.stage).toBe("idle");
    expect(conn.sendRawTransaction).not.toHaveBeenCalled();
  });

  it("treats an on-chain error as a failure", async () => {
    conn.confirmTransaction.mockResolvedValue({ value: { err: { InstructionError: [0, "Custom"] } } });
    const { wrapper } = createQueryWrapper();
    const { result } = renderHook(() => useDevnetTransfer(provider() as never, owner), { wrapper });
    await act(async () => {
      await result.current.mutateAsync({ recipient: to, amount: 0.1 }).catch(() => undefined);
    });
    await waitFor(() => expect(result.current.error?.message).toMatch(/Transaction failed/));
  });

  it("refuses to run without a wallet", async () => {
    const { wrapper } = createQueryWrapper();
    const { result } = renderHook(() => useDevnetTransfer(undefined, null), { wrapper });
    await act(async () => {
      await result.current.mutateAsync({ recipient: to, amount: 0.1 }).catch(() => undefined);
    });
    await waitFor(() => expect(result.current.error?.message).toBe("Wallet not connected"));
  });
});

describe("devnet balance and airdrop", () => {
  it("reads the devnet balance in SOL and refreshes it after an airdrop", async () => {
    conn.getBalance.mockResolvedValue(3_000_000_000);
    conn.requestAirdrop.mockResolvedValue("airdrop-sig");
    conn.getLatestBlockhash.mockResolvedValue({ blockhash, lastValidBlockHeight: 1 });
    conn.confirmTransaction.mockResolvedValue({ value: { err: null } });
    const { wrapper } = createQueryWrapper();
    const balance = renderHook(() => useDevnetBalance(owner), { wrapper });
    await waitFor(() => expect(balance.result.current.data).toBe(3));

    const airdrop = renderHook(() => useDevnetAirdrop(owner), { wrapper });
    await act(async () => {
      await airdrop.result.current.mutateAsync();
    });
    expect(conn.requestAirdrop).toHaveBeenCalledWith(owner, 1_000_000_000);
    await waitFor(() => expect(conn.getBalance).toHaveBeenCalledTimes(2));
  });

  it("reset returns to idle", async () => {
    const { wrapper } = createQueryWrapper();
    const { result } = renderHook(() => useDevnetTransfer(provider() as never, owner), { wrapper });
    await act(async () => {
      await result.current.mutateAsync({ recipient: to, amount: 0.1 });
    });
    act(() => result.current.reset());
    expect(result.current.stage).toBe("idle");
  });
});
