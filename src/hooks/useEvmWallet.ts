import { useCallback, useEffect, useState } from "react";
import { BrowserProvider, verifyMessage } from "ethers";
import { getPhantomEvmProvider } from "../lib/phantom";
import { toHexChainId } from "../lib/chains";

type Status = "unavailable" | "disconnected" | "connecting" | "connected";

/**
 * Phantom's EVM side (window.phantom.ethereum, EIP-1193): accounts, chain
 * switching and personal_sign, kept in sync with events from the extension.
 */
export function useEvmWallet() {
  // Detected after mount: the injected provider does not exist during prerendering.
  const [provider, setProvider] = useState<ReturnType<typeof getPhantomEvmProvider>>(undefined);
  const [address, setAddress] = useState<string | null>(null);
  const [chainId, setChainId] = useState<number | null>(null);
  const [status, setStatus] = useState<Status>("unavailable");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const detected = getPhantomEvmProvider();
    if (!detected) return;
    setProvider(detected);
    setStatus("disconnected");
  }, []);

  useEffect(() => {
    if (!provider) return;

    const onAccounts = (accounts: string[]) => {
      setAddress(accounts[0] ?? null);
      setStatus(accounts[0] ? "connected" : "disconnected");
    };
    const onChain = (hexId: string) => setChainId(Number.parseInt(hexId, 16));

    provider.on("accountsChanged", onAccounts);
    provider.on("chainChanged", onChain);

    // eth_accounts never prompts: it only returns already-authorized accounts.
    provider
      .request({ method: "eth_accounts" })
      .then((accounts) => onAccounts(accounts as string[]))
      .catch(() => undefined);
    provider
      .request({ method: "eth_chainId" })
      .then((id) => onChain(id as string))
      .catch(() => undefined);

    return () => {
      provider.removeListener("accountsChanged", onAccounts);
      provider.removeListener("chainChanged", onChain);
    };
  }, [provider]);

  const connect = useCallback(async () => {
    if (!provider) return;
    setError(null);
    setStatus("connecting");
    try {
      const accounts = (await provider.request({ method: "eth_requestAccounts" })) as string[];
      setAddress(accounts[0] ?? null);
      setStatus(accounts[0] ? "connected" : "disconnected");
      const id = (await provider.request({ method: "eth_chainId" })) as string;
      setChainId(Number.parseInt(id, 16));
    } catch (e) {
      setStatus("disconnected");
      setError(e instanceof Error ? e.message : "Connection rejected");
    }
  }, [provider]);

  const switchChain = useCallback(
    async (numericId: number) => {
      if (!provider) return;
      setError(null);
      try {
        await provider.request({
          method: "wallet_switchEthereumChain",
          params: [{ chainId: toHexChainId(numericId) }],
        });
        setChainId(numericId);
      } catch (e) {
        setError(e instanceof Error ? e.message : "Could not switch network");
      }
    },
    [provider],
  );

  /** Signs with personal_sign and verifies locally by recovering the signer. */
  const signAndVerify = useCallback(
    async (message: string) => {
      if (!provider || !address) throw new Error("Wallet not connected");
      const signer = await new BrowserProvider(provider).getSigner(address);
      const signature = await signer.signMessage(message);
      const recovered = verifyMessage(message, signature);
      return { signature, verified: recovered.toLowerCase() === address.toLowerCase() };
    },
    [provider, address],
  );

  return { provider, address, chainId, status, error, connect, switchChain, signAndVerify };
}
