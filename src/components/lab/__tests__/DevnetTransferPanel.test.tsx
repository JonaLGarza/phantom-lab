import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Keypair, type PublicKey } from "@solana/web3.js";
import DevnetTransferPanel from "../DevnetTransferPanel";
import type { usePhantom } from "../../../hooks/usePhantom";

const mutate = vi.fn();

// Network-free: the hooks are tested separately; here we test the form.
vi.mock("../../../hooks/useDevnetTransfer", () => ({
  useDevnetBalance: () => ({ data: 2, isPending: false, isError: false }),
  useDevnetAirdrop: () => ({ mutate: vi.fn(), isPending: false, isError: false }),
  useDevnetTransfer: () => ({
    mutate,
    stage: "idle",
    isPending: false,
    isSuccess: false,
    isError: false,
  }),
}));

const owner = Keypair.generate().publicKey;
const phantom = (publicKey: PublicKey | null) =>
  ({ provider: {}, publicKey }) as unknown as ReturnType<typeof usePhantom>;

describe("DevnetTransferPanel", () => {
  beforeEach(() => mutate.mockReset());

  it("asks to connect first when there is no wallet", () => {
    render(<DevnetTransferPanel phantom={phantom(null)} />);
    expect(screen.getByText(/Connect Phantom in the Solana mainnet section/)).toBeInTheDocument();
  });

  it("prefills the connected address and shows the devnet balance", () => {
    render(<DevnetTransferPanel phantom={phantom(owner)} />);
    expect(screen.getByLabelText("Recipient address")).toHaveValue(owner.toBase58());
    expect(screen.getByText("2.0000 SOL")).toBeInTheDocument();
  });

  it("blocks invalid input with readable errors", async () => {
    const user = userEvent.setup();
    render(<DevnetTransferPanel phantom={phantom(owner)} />);

    await user.clear(screen.getByLabelText("Recipient address"));
    await user.type(screen.getByLabelText("Recipient address"), "nope");
    await user.clear(screen.getByLabelText("Amount (SOL)"));
    await user.type(screen.getByLabelText("Amount (SOL)"), "5");
    await user.click(screen.getByRole("button", { name: /Send/ }));

    expect(await screen.findByText("Not a valid Solana address")).toBeInTheDocument();
    expect(screen.getByText("Max 1 SOL and within your devnet balance")).toBeInTheDocument();
    expect(mutate).not.toHaveBeenCalled();
  });

  it("submits parsed values", async () => {
    const user = userEvent.setup();
    const to = Keypair.generate().publicKey.toBase58();
    render(<DevnetTransferPanel phantom={phantom(owner)} />);

    await user.clear(screen.getByLabelText("Recipient address"));
    await user.type(screen.getByLabelText("Recipient address"), to);
    await user.clear(screen.getByLabelText("Amount (SOL)"));
    await user.type(screen.getByLabelText("Amount (SOL)"), "0.05");
    await user.click(screen.getByRole("button", { name: /Send/ }));

    await waitFor(() => expect(mutate).toHaveBeenCalled());
    expect(mutate.mock.calls[0][0]).toEqual({ recipient: to, amount: 0.05 });
  });
});
