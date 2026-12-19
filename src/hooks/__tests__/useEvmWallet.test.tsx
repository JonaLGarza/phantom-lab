import { afterEach, describe, expect, it } from "vitest";
import { Wallet, getBytes, hexlify } from "ethers";
import { act, renderHook, waitFor } from "@testing-library/react";
import { useEvmWallet } from "../useEvmWallet";
import { fakeEvmProvider } from "../../test/fakeWallets";

const install = (provider: ReturnType<typeof fakeEvmProvider>) => {
  (window as unknown as { phantom: unknown }).phantom = { ethereum: provider };
  return provider;
};

afterEach(() => {
  delete (window as unknown as { phantom?: unknown }).phantom;
});

describe("useEvmWallet", () => {
  it("stays unavailable and does nothing without Phantom", async () => {
    const { result } = renderHook(() => useEvmWallet());
    expect(result.current.status).toBe("unavailable");
    await act(() => result.current.connect());
    await act(() => result.current.switchChain(137));
    expect(result.current.status).toBe("unavailable");
    await expect(result.current.signAndVerify("hi")).rejects.toThrow("Wallet not connected");
  });

  it("reports a rejected connection and a failed network switch", async () => {
    const provider = install(fakeEvmProvider());
    const original = provider.request.getMockImplementation()!;
    provider.request.mockImplementation(async (args) => {
      if (args.method === "eth_requestAccounts") throw new Error("User rejected the request.");
      if (args.method === "wallet_switchEthereumChain") throw "unsupported";
      return original(args);
    });
    const { result } = renderHook(() => useEvmWallet());
    await waitFor(() => expect(result.current.status).toBe("disconnected"));

    await act(() => result.current.connect());
    expect(result.current.status).toBe("disconnected");
    expect(result.current.error).toBe("User rejected the request.");

    await act(() => result.current.switchChain(137));
    expect(result.current.error).toBe("Could not switch network");
  });

  it("signs with personal_sign and verifies the signer locally", async () => {
    // Fixed test key: Wallet.createRandom() hits a Buffer/Uint8Array realm mismatch under jsdom.
    const wallet = new Wallet(`0x${"11".repeat(32)}`);
    const provider = install(fakeEvmProvider({ accounts: [wallet.address] }));
    const original = provider.request.getMockImplementation()!;
    provider.request.mockImplementation(async (args) => {
      if (args.method === "personal_sign") {
        const [data] = args.params as [string];
        return wallet.signMessage(getBytes(data));
      }
      return original(args);
    });
    const { result } = renderHook(() => useEvmWallet());
    await waitFor(() => expect(result.current.status).toBe("connected"));

    const { signature, verified } = await result.current.signAndVerify("hello");
    expect(verified).toBe(true);
    expect(hexlify(signature)).toMatch(/^0x[0-9a-f]{130}$/);
  });

  it("restores an already-authorized account without prompting", async () => {
    const provider = install(fakeEvmProvider({ accounts: ["0xabc"], chainId: "0x2105" }));
    const { result } = renderHook(() => useEvmWallet());
    await waitFor(() => expect(result.current.address).toBe("0xabc"));
    expect(result.current.chainId).toBe(8453);
    expect(provider.request).not.toHaveBeenCalledWith({ method: "eth_requestAccounts" });
  });

  it("connects on request and switches chains with a hex chain id", async () => {
    const provider = install(fakeEvmProvider());
    const { result } = renderHook(() => useEvmWallet());

    await act(() => result.current.connect());
    expect(result.current.status).toBe("connected");
    expect(result.current.chainId).toBe(1);

    await act(() => result.current.switchChain(137));
    expect(provider.request).toHaveBeenCalledWith({
      method: "wallet_switchEthereumChain",
      params: [{ chainId: "0x89" }],
    });
    expect(result.current.chainId).toBe(137);
  });

  it("follows chain and account events from the extension", async () => {
    const provider = install(fakeEvmProvider({ accounts: ["0xabc"] }));
    const { result } = renderHook(() => useEvmWallet());
    await waitFor(() => expect(result.current.status).toBe("connected"));

    act(() => provider.emit("chainChanged", "0x89"));
    expect(result.current.chainId).toBe(137);

    act(() => provider.emit("accountsChanged", []));
    expect(result.current.status).toBe("disconnected");
  });
});
