import { describe, expect, it } from "vitest";
import { act, renderHook } from "@testing-library/react";
import { useBitcoinWallet } from "../useBitcoinWallet";
import { fakeBitcoinProvider } from "../../test/fakeWallets";

const install = () => {
  const provider = fakeBitcoinProvider();
  (window as unknown as { phantom: unknown }).phantom = { bitcoin: provider };
  return provider;
};

describe("useBitcoinWallet", () => {
  it("is unavailable without Phantom", () => {
    const { result } = renderHook(() => useBitcoinWallet());
    expect(result.current.status).toBe("unavailable");
  });

  it("connects and exposes the payment account", async () => {
    install();
    const { result } = renderHook(() => useBitcoinWallet());
    await act(() => result.current.connect());
    expect(result.current.status).toBe("connected");
    expect(result.current.accounts).toHaveLength(2);
    expect(result.current.payment?.addressType).toBe("p2wpkh");
  });

  it("signs with the given address and follows account changes", async () => {
    const provider = install();
    const { result } = renderHook(() => useBitcoinWallet());
    await act(() => result.current.connect());

    const signature = await result.current.signMessage(result.current.payment!.address, "hi");
    expect(signature).toEqual(new Uint8Array([1, 2]));
    expect(provider.signMessage).toHaveBeenCalledWith(provider.accounts[0].address, new TextEncoder().encode("hi"));

    act(() => provider.emit("accountsChanged", []));
    expect(result.current.status).toBe("disconnected");
  });
});
