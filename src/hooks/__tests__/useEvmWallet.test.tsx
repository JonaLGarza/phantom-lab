import { describe, expect, it } from "vitest";
import { act, renderHook, waitFor } from "@testing-library/react";
import { useEvmWallet } from "../useEvmWallet";
import { fakeEvmProvider } from "../../test/fakeWallets";

const install = (provider: ReturnType<typeof fakeEvmProvider>) => {
  (window as unknown as { phantom: unknown }).phantom = { ethereum: provider };
  return provider;
};

describe("useEvmWallet", () => {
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
