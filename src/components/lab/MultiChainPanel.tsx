import { useState } from "react";
import { CheckCircle2, PenLine, Wallet, XCircle } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "../ui/button";
import { useEvmWallet } from "../../hooks/useEvmWallet";
import { useBitcoinWallet } from "../../hooks/useBitcoinWallet";
import { useChainBalance, useChainHeights } from "../../hooks/useMultiChain";
import { evmChains, getEvmChainByNumericId } from "../../lib/chains";
import { shortenAddress, toHex } from "../../lib/phantom";
import { card } from "./card";

const nf = new Intl.NumberFormat();

function ChainHeights() {
  const { t } = useTranslation();
  const chains = useChainHeights();
  return (
    <div className={card}>
      <h3 className="font-semibold mb-4">{t("web3lab.multichain.heights")}</h3>
      <table className="w-full text-sm">
        <thead className="sr-only">
          <tr>
            <th scope="col">{t("live.network")}</th>
            <th scope="col">{t("live.unit")}</th>
            <th scope="col">{t("live.height")}</th>
          </tr>
        </thead>
        <tbody>
          {chains.map(({ info, height, isPending, isError }) => (
            <tr key={info.id} className="border-b border-border last:border-0">
              <th scope="row" className="py-2 text-left font-medium">{info.name}</th>
              <td className="py-2 text-xs text-muted-foreground">{t(`web3lab.multichain.${info.heightLabel}`)}</td>
              <td className="py-2 text-right font-mono tabular-nums">
                {isError ? (
                  <span className="text-red-500">{t("web3lab.network.error")}</span>
                ) : isPending ? (
                  "…"
                ) : (
                  nf.format(height ?? 0)
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function EvmWallet() {
  const { t } = useTranslation();
  const { address, chainId, status, error, connect, switchChain, signAndVerify } = useEvmWallet();
  const current = chainId ? getEvmChainByNumericId(chainId) : undefined;
  const balance = useChainBalance(current?.id ?? null, address);
  const [result, setResult] = useState<{ signature: string; verified: boolean } | null>(null);
  const [signError, setSignError] = useState<string | null>(null);

  if (status === "unavailable") {
    return (
      <div className={card}>
        <h3 className="font-semibold mb-2">{t("web3lab.multichain.evm_wallet")}</h3>
        <p className="text-sm text-muted-foreground">{t("web3lab.wallet.not_installed")}</p>
      </div>
    );
  }

  if (!address) {
    return (
      <div className={card}>
        <h3 className="font-semibold mb-2">{t("web3lab.multichain.evm_wallet")}</h3>
        <p className="text-sm text-muted-foreground mb-4">{t("web3lab.multichain.connect_hint")}</p>
        <Button onClick={connect} disabled={status === "connecting"}>
          <Wallet className="size-4" />
          {status === "connecting" ? t("web3lab.wallet.connecting") : t("web3lab.multichain.connect")}
        </Button>
        {error && <p className="text-xs text-red-500 mt-3">{error}</p>}
      </div>
    );
  }

  const onSign = async () => {
    setSignError(null);
    setResult(null);
    try {
      setResult(await signAndVerify(t("web3lab.wallet.sign_message")));
    } catch (e) {
      setSignError(e instanceof Error ? e.message : String(e));
    }
  };

  return (
    <div className={card}>
      <h3 className="font-semibold mb-4">{t("web3lab.multichain.evm_wallet")}</h3>
      <div className="space-y-3 text-sm">
        <div className="flex justify-between">
          <span className="text-muted-foreground">{t("web3lab.wallet.address")}</span>
          <span className="font-mono">{shortenAddress(address, 6)}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-muted-foreground">{t("web3lab.multichain.network")}</span>
          <span>{current?.name ?? (chainId ? `#${chainId}` : "—")}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-muted-foreground">{t("web3lab.wallet.balance")}</span>
          <span className="font-mono tabular-nums">
            {!current
              ? "—"
              : balance.isPending
                ? "…"
                : balance.isError
                  ? "—"
                  : `${balance.data?.toFixed(5)} ${current.symbol}`}
          </span>
        </div>

        <div role="group" aria-label={t("web3lab.multichain.switch")} className="flex flex-wrap gap-2 pt-1">
          {evmChains.map((c) => (
            <Button
              key={c.id}
              size="sm"
              variant={c.evmChainId === chainId ? "default" : "secondary"}
              onClick={() => switchChain(c.evmChainId!)}
            >
              {c.name}
            </Button>
          ))}
        </div>
        {error && <p className="text-xs text-red-500">{error}</p>}

        <div className="pt-2 border-t border-border">
          <Button variant="secondary" size="sm" onClick={onSign}>
            <PenLine className="size-4" /> {t("web3lab.multichain.sign_verify")}
          </Button>
          {result && (
            <p className="mt-2 text-xs flex items-center gap-1">
              {result.verified ? (
                <CheckCircle2 className="size-3 text-signal" />
              ) : (
                <XCircle className="size-3 text-red-500" />
              )}
              {result.verified ? t("web3lab.multichain.verified") : t("web3lab.multichain.not_verified")}
              <span className="font-mono text-muted-foreground truncate">{result.signature.slice(0, 22)}…</span>
            </p>
          )}
          {signError && <p className="mt-2 text-xs text-red-500">{signError}</p>}
        </div>
      </div>
    </div>
  );
}

function BitcoinWallet() {
  const { t } = useTranslation();
  const { accounts, payment, status, error, connect, signMessage } = useBitcoinWallet();
  const balance = useChainBalance("bitcoin", payment?.address ?? null);
  const [signature, setSignature] = useState<string | null>(null);
  const [signError, setSignError] = useState<string | null>(null);

  if (status === "unavailable") {
    return (
      <div className={card}>
        <h3 className="font-semibold mb-2">{t("web3lab.bitcoin.title")}</h3>
        <p className="text-sm text-muted-foreground">{t("web3lab.wallet.not_installed")}</p>
      </div>
    );
  }

  if (!accounts.length) {
    return (
      <div className={card}>
        <h3 className="font-semibold mb-2">{t("web3lab.bitcoin.title")}</h3>
        <p className="text-sm text-muted-foreground mb-4">{t("web3lab.bitcoin.connect_hint")}</p>
        <Button onClick={connect} disabled={status === "connecting"}>
          <Wallet className="size-4" />
          {status === "connecting" ? t("web3lab.wallet.connecting") : t("web3lab.bitcoin.connect")}
        </Button>
        {error && <p className="text-xs text-red-500 mt-3">{error}</p>}
      </div>
    );
  }

  const onSign = async () => {
    if (!payment) return;
    setSignError(null);
    try {
      setSignature(toHex(await signMessage(payment.address, t("web3lab.wallet.sign_message"))));
    } catch (e) {
      setSignError(e instanceof Error ? e.message : String(e));
    }
  };

  return (
    <div className={card}>
      <h3 className="font-semibold mb-4">{t("web3lab.bitcoin.title")}</h3>
      <div className="space-y-3 text-sm">
        {accounts.map((a) => (
          <div key={a.address} className="flex justify-between gap-4">
            <span className="text-muted-foreground">
              {t(`web3lab.bitcoin.purpose.${a.purpose}`)}{" "}
              <span className="text-xs">({a.addressType === "p2tr" ? "Taproot" : a.addressType === "p2wpkh" ? "Native SegWit" : a.addressType})</span>
            </span>
            <a
              className="font-mono underline"
              href={`https://mempool.space/address/${a.address}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              {shortenAddress(a.address, 6)}
            </a>
          </div>
        ))}
        <div className="flex justify-between">
          <span className="text-muted-foreground">{t("web3lab.wallet.balance")}</span>
          <span className="font-mono tabular-nums">
            {!payment ? "—" : balance.isPending ? "…" : balance.isError ? "—" : `${balance.data?.toFixed(8)} BTC`}
          </span>
        </div>
        <div className="pt-2 border-t border-border">
          <Button variant="secondary" size="sm" onClick={onSign} disabled={!payment}>
            <PenLine className="size-4" /> {t("web3lab.bitcoin.sign")}
          </Button>
          {signature && (
            <p className="mt-2 text-xs font-mono break-all text-muted-foreground">
              BIP-322: {signature.slice(0, 48)}…
            </p>
          )}
          {signError && <p className="mt-2 text-xs text-red-500">{signError}</p>}
        </div>
      </div>
    </div>
  );
}

export default function MultiChainPanel() {
  return (
    <div className="grid gap-6 md:grid-cols-2">
      <ChainHeights />
      <EvmWallet />
      <BitcoinWallet />
    </div>
  );
}
