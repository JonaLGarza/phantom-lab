import { Activity, ExternalLink, Layers, LogOut, PenLine, Timer, Wallet } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "../ui/button";
import { usePhantom } from "../../hooks/usePhantom";
import {
  useNetworkStats,
  useRecentSignatures,
  useSignMessage,
  useSolBalance,
} from "../../hooks/useSolanaQueries";
import { shortenAddress, toHex } from "../../lib/phantom";
import { card } from "./card";
import { lazy, Suspense } from "react";

// ethers.js only loads with the multi-chain section.
const MultiChainPanel = lazy(() => import("./MultiChainPanel"));
// @solana/web3.js is only needed to build and send transactions.
const DevnetTransferPanel = lazy(() => import("./DevnetTransferPanel"));
import MarketsPanel from "./MarketsPanel";
const nf = new Intl.NumberFormat();

function Stat({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="flex items-center gap-3">
      <span className="text-primary">{icon}</span>
      <div>
        <div className="text-xs text-muted-foreground">{label}</div>
        <div className="font-mono font-semibold tabular-nums">{value}</div>
      </div>
    </div>
  );
}

function NetworkPanel() {
  const { t } = useTranslation();
  const { data, isPending, isError, isFetching, dataUpdatedAt } = useNetworkStats();

  return (
    <div className={card}>
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-semibold">{t("web3lab.network.title")}</h3>
        <span className="flex items-center gap-2 text-xs text-muted-foreground">
          <span
            className={`h-2 w-2 rounded-full ${isError ? "bg-red-500" : isFetching ? "bg-amber-400 animate-pulse" : "bg-signal"}`}
          />
          {isError
            ? t("web3lab.network.error")
            : dataUpdatedAt
              ? new Date(dataUpdatedAt).toLocaleTimeString()
              : t("web3lab.loading")}
        </span>
      </div>
      {isPending && !isError ? (
        <p className="text-sm text-muted-foreground">{t("web3lab.loading")}</p>
      ) : data ? (
        <div className="grid grid-cols-2 gap-4">
          <Stat icon={<Layers className="size-4" />} label={t("web3lab.network.slot")} value={nf.format(data.slot)} />
          <Stat icon={<Activity className="size-4" />} label="TPS" value={nf.format(data.tps)} />
          <Stat icon={<Timer className="size-4" />} label={t("web3lab.network.epoch")} value={String(data.epoch)} />
          <Stat
            icon={<Timer className="size-4" />}
            label={t("web3lab.network.progress")}
            value={`${(data.epochProgress * 100).toFixed(1)}%`}
          />
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">{t("web3lab.network.error_hint")}</p>
      )}
    </div>
  );
}

function WalletPanel({ phantom }: { phantom: ReturnType<typeof usePhantom> }) {
  const { t } = useTranslation();
  const { publicKey, status, error, connect, disconnect, signMessage } = phantom;
  const balance = useSolBalance(publicKey);
  const signatures = useRecentSignatures(publicKey);
  const sign = useSignMessage(signMessage);

  if (status === "unavailable") {
    return (
      <div className={card}>
        <h3 className="font-semibold mb-2">{t("web3lab.wallet.title")}</h3>
        <p className="text-sm text-muted-foreground mb-4">{t("web3lab.wallet.not_installed")}</p>
        <Button variant="secondary" asChild>
          <a href="https://phantom.com/download" target="_blank" rel="noopener noreferrer">
            <ExternalLink className="size-4" /> {t("web3lab.wallet.install")}
          </a>
        </Button>
      </div>
    );
  }

  if (!publicKey) {
    return (
      <div className={card}>
        <h3 className="font-semibold mb-2">{t("web3lab.wallet.title")}</h3>
        <p className="text-sm text-muted-foreground mb-4">{t("web3lab.wallet.connect_hint")}</p>
        <Button onClick={connect} disabled={status === "connecting"}>
          <Wallet className="size-4" />
          {status === "connecting" ? t("web3lab.wallet.connecting") : t("web3lab.wallet.connect")}
        </Button>
        {error && <p className="text-xs text-red-500 mt-3">{error}</p>}
      </div>
    );
  }

  const address = publicKey.toBase58();

  return (
    <div className={card}>
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-semibold">{t("web3lab.wallet.title")}</h3>
        <Button variant="ghost" size="sm" onClick={disconnect}>
          <LogOut className="size-4" /> {t("web3lab.wallet.disconnect")}
        </Button>
      </div>

      <div className="space-y-3 text-sm">
        <div className="flex justify-between">
          <span className="text-muted-foreground">{t("web3lab.wallet.address")}</span>
          <a
            className="font-mono underline"
            href={`https://solscan.io/account/${address}`}
            target="_blank"
            rel="noopener noreferrer"
          >
            {shortenAddress(address)}
          </a>
        </div>
        <div className="flex justify-between">
          <span className="text-muted-foreground">{t("web3lab.wallet.balance")}</span>
          <span className="font-mono tabular-nums">
            {balance.isPending ? "…" : balance.isError ? "—" : `${balance.data?.toFixed(4)} SOL`}
          </span>
        </div>

        <div>
          <div className="text-muted-foreground mb-1">{t("web3lab.wallet.recent_tx")}</div>
          {signatures.isPending ? (
            <p className="text-xs text-muted-foreground">{t("web3lab.loading")}</p>
          ) : signatures.data?.length ? (
            <ul className="space-y-1">
              {signatures.data.map((s) => (
                <li key={s.signature} className="flex justify-between text-xs font-mono">
                  <a
                    className="underline"
                    href={`https://solscan.io/tx/${s.signature}`}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {shortenAddress(s.signature, 6)}
                  </a>
                  <span className={s.err ? "text-red-500" : "text-signal"}>
                    {s.err ? "failed" : "ok"}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-xs text-muted-foreground">{t("web3lab.wallet.no_tx")}</p>
          )}
        </div>

        <div className="pt-2 border-t border-border">
          <Button
            variant="secondary"
            size="sm"
            disabled={sign.isPending}
            onClick={() => sign.mutate(`${t("web3lab.wallet.sign_message")}\n${new Date().toISOString()}`)}
          >
            <PenLine className="size-4" /> {t("web3lab.wallet.sign")}
          </Button>
          {sign.isSuccess && (
            <p className="mt-2 text-xs font-mono break-all text-muted-foreground">
              {t("web3lab.wallet.signature")}: {toHex(sign.data).slice(0, 48)}…
            </p>
          )}
          {sign.isError && <p className="mt-2 text-xs text-red-500">{sign.error.message}</p>}
        </div>
      </div>
    </div>
  );
}

function Section({ id, title, intro, children }: { id: string; title: string; intro: string; children: React.ReactNode }) {
  return (
    <section className="mt-16 first:mt-0" aria-labelledby={id}>
      <h2 id={id} className="text-[clamp(1.5rem,2.6vw,1.875rem)] font-semibold">{title}</h2>
      <p className="mt-2 mb-6 max-w-[70ch] text-muted-foreground">{intro}</p>
      {children}
    </section>
  );
}

export default function Web3Lab() {
  const { t } = useTranslation();
  const phantom = usePhantom();
  return (
    <>
      <Section id="lab-solana" title={t("web3lab.sections.solana")} intro={t("web3lab.sections.solana_intro")}>
        <div className="grid gap-6 md:grid-cols-2">
          <NetworkPanel />
          <WalletPanel phantom={phantom} />
        </div>
      </Section>
      <Section id="lab-markets" title={t("web3lab.sections.markets")} intro={t("web3lab.sections.markets_intro")}>
        <MarketsPanel />
      </Section>
      <Section id="lab-multichain" title={t("web3lab.sections.multichain")} intro={t("web3lab.sections.multichain_intro")}>
        <Suspense fallback={<p className="text-sm text-muted-foreground">{t("web3lab.loading")}</p>}>
          <MultiChainPanel />
        </Suspense>
      </Section>
      <Section id="lab-devnet" title={t("web3lab.sections.devnet")} intro={t("web3lab.sections.devnet_intro")}>
        <div className="max-w-xl">
          <Suspense fallback={<div className="h-80 rounded-xl border border-border" aria-busy="true" />}>
            <DevnetTransferPanel phantom={phantom} />
          </Suspense>
        </div>
      </Section>
      <p className="mt-16 text-sm text-muted-foreground">
        {t("web3lab.stack")}{" "}
        <a
          className="underline underline-offset-4 hover:text-foreground"
          href="https://github.com/JonaLGarza/phantom-lab"
          target="_blank"
          rel="noopener noreferrer"
        >
          {t("web3lab.view_source")}
        </a>
      </p>
    </>
  );
}
