import { describe, expect, it } from "vitest";
import { act, renderHook, waitFor } from "@testing-library/react";
import { usePhantom } from "../usePhantom";
import { fakeKey, fakeSolanaProvider } from "../../test/fakeWallets";

const install = (provider: ReturnType<typeof fakeSolanaProvider>) => {
  (window as unknown as { phantom: unknown }).phantom = { solana: provider };
  return provider;
};

describe("usePhantom", () => {
  it("reports unavailable when Phantom is not installed", async () => {
    delete (window as unknown as { phantom?: unknown }).phantom;
    const { result } = renderHook(() => usePhantom());
    expect(result.current.status).toBe("unavailable");
    await act(() => result.current.connect());
    expect(result.current.status).toBe("unavailable");
    await expect(result.current.signMessage("hi")).rejects.toThrow("Phantom not available");
  });

  it("signs a UTF-8 message", async () => {
    const provider = install(fakeSolanaProvider());
    const { result } = renderHook(() => usePhantom());
    await waitFor(() => expect(result.current.status).toBe("disconnected"));
    const signature = await result.current.signMessage("hello");
    expect(Array.from(signature)).toEqual([0xde, 0xad, 0xbe, 0xef]);
    expect(provider.signMessage).toHaveBeenCalledWith(new TextEncoder().encode("hello"), "utf8");
  });

  it("follows connect events and treats a null account change as a disconnect", async () => {
    const provider = install(fakeSolanaProvider());
    const { result } = renderHook(() => usePhantom());
    await waitFor(() => expect(result.current.status).toBe("disconnected"));

    act(() => provider.emit("connect", provider.key));
    expect(result.current.status).toBe("connected");
    expect(result.current.publicKey?.toBase58()).toBe(provider.key.toBase58());

    act(() => provider.emit("accountChanged", null));
    expect(result.current.status).toBe("disconnected");
    expect(result.current.publicKey).toBeNull();
  });

  it("tries a silent trusted reconnect on mount", async () => {
    const provider = install(fakeSolanaProvider());
    renderHook(() => usePhantom());
    await waitFor(() => expect(provider.connect).toHaveBeenCalledWith({ onlyIfTrusted: true }));
  });

  it("connects, follows account changes and disconnects", async () => {
    const provider = install(fakeSolanaProvider());
    const { result } = renderHook(() => usePhantom());

    await act(() => result.current.connect());
    expect(result.current.status).toBe("connected");
    expect(result.current.publicKey?.toBase58()).toBe(provider.key.toBase58());

    act(() => provider.emit("accountChanged", fakeKey("Other111111111111111111111111111111111111111")));
    expect(result.current.publicKey?.toBase58()).toBe("Other111111111111111111111111111111111111111");

    await act(() => result.current.disconnect());
    expect(result.current.status).toBe("disconnected");
    expect(result.current.publicKey).toBeNull();
  });

  it("surfaces a rejected connection as an error", async () => {
    install(fakeSolanaProvider({ rejectConnect: true }));
    const { result } = renderHook(() => usePhantom());
    await act(() => result.current.connect());
    expect(result.current.status).toBe("disconnected");
    expect(result.current.error).toMatch(/rejected/);
  });

  it("removes its listeners on unmount", () => {
    const provider = install(fakeSolanaProvider());
    const { unmount } = renderHook(() => usePhantom());
    unmount();
    expect(provider.removeListener).toHaveBeenCalledTimes(3);
  });
});
