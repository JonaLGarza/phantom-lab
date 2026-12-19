import { useCallback, useEffect, useState } from "react";
import { getPhantomBitcoinProvider, type BtcAccount } from "../lib/phantom";

type Status = "unavailable" | "disconnected" | "connecting" | "connected";

/**
 * Phantom's Bitcoin provider: a payment account (Native SegWit or Taproot)
 * plus an ordinals account (Taproot), and BIP-322 message signing.
 */
export function useBitcoinWallet() {
  // Detected after mount: the injected provider does not exist during prerendering.
  const [provider, setProvider] = useState<ReturnType<typeof getPhantomBitcoinProvider>>(undefined);
  const [accounts, setAccounts] = useState<BtcAccount[]>([]);
  const [status, setStatus] = useState<Status>("unavailable");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const detected = getPhantomBitcoinProvider();
    if (!detected) return;
    setProvider(detected);
    setStatus("disconnected");
  }, []);

  useEffect(() => {
    if (!provider) return;
    const onAccounts = (next: BtcAccount[]) => {
      setAccounts(next);
      setStatus(next.length ? "connected" : "disconnected");
    };
    provider.on("accountsChanged", onAccounts);
    return () => provider.removeListener("accountsChanged", onAccounts);
  }, [provider]);

  const connect = useCallback(async () => {
    if (!provider) return;
    setError(null);
    setStatus("connecting");
    try {
      const next = await provider.requestAccounts();
      setAccounts(next);
      setStatus(next.length ? "connected" : "disconnected");
    } catch (e) {
      setStatus("disconnected");
      setError(e instanceof Error ? e.message : "Connection rejected");
    }
  }, [provider]);

  const signMessage = useCallback(
    async (address: string, message: string) => {
      if (!provider) throw new Error("Phantom not available");
      const { signature } = await provider.signMessage(address, new TextEncoder().encode(message));
      return signature;
    },
    [provider],
  );

  const payment = accounts.find((a) => a.purpose === "payment") ?? null;
  return { provider, accounts, payment, status, error, connect, signMessage };
}
