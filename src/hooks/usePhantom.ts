import { useCallback, useEffect, useState } from "react";
import type { PublicKey } from "@solana/web3.js";
import { getPhantomProvider } from "../lib/phantom";

type Status = "unavailable" | "disconnected" | "connecting" | "connected";

/**
 * Wraps the Phantom injected provider: eager (trusted) reconnect,
 * connect / disconnect, and account switching from inside the extension.
 */
export function usePhantom() {
  // Detected after mount: the injected provider does not exist during prerendering.
  const [provider, setProvider] = useState<ReturnType<typeof getPhantomProvider>>(undefined);
  const [publicKey, setPublicKey] = useState<PublicKey | null>(provider?.publicKey ?? null);
  const [status, setStatus] = useState<Status>(
    !provider ? "unavailable" : provider.isConnected ? "connected" : "disconnected",
  );
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const detected = getPhantomProvider();
    if (!detected) return;
    setProvider(detected);
    setPublicKey(detected.publicKey ?? null);
    setStatus(detected.isConnected ? "connected" : "disconnected");
  }, []);

  useEffect(() => {
    if (!provider) return;

    const onConnect = (key?: PublicKey | null) => {
      setPublicKey(key ?? provider.publicKey);
      setStatus("connected");
    };
    const onDisconnect = () => {
      setPublicKey(null);
      setStatus("disconnected");
    };
    const onAccountChanged = (key?: PublicKey | null) => {
      if (key) setPublicKey(key);
      else onDisconnect();
    };

    provider.on("connect", onConnect);
    provider.on("disconnect", onDisconnect);
    provider.on("accountChanged", onAccountChanged);

    // Silently reconnect if the user already trusted this site.
    provider.connect({ onlyIfTrusted: true }).catch(() => undefined);

    return () => {
      const off = (provider.removeListener ?? provider.off)?.bind(provider);
      off?.("connect", onConnect as (...args: unknown[]) => void);
      off?.("disconnect", onDisconnect as (...args: unknown[]) => void);
      off?.("accountChanged", onAccountChanged as (...args: unknown[]) => void);
    };
  }, [provider]);

  const connect = useCallback(async () => {
    if (!provider) return;
    setError(null);
    setStatus("connecting");
    try {
      const { publicKey: key } = await provider.connect();
      setPublicKey(key);
      setStatus("connected");
    } catch (e) {
      setStatus("disconnected");
      setError(e instanceof Error ? e.message : "Connection rejected");
    }
  }, [provider]);

  const disconnect = useCallback(async () => {
    await provider?.disconnect();
  }, [provider]);

  const signMessage = useCallback(
    async (message: string) => {
      if (!provider) throw new Error("Phantom not available");
      const { signature } = await provider.signMessage(new TextEncoder().encode(message), "utf8");
      return signature;
    },
    [provider],
  );

  return { provider, publicKey, status, error, connect, disconnect, signMessage };
}
