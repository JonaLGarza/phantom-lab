import { useMemo } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Droplets, ExternalLink, Send } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "../ui/button";
import Input from "../ui/field";
import type { usePhantom } from "../../hooks/usePhantom";
import {
  useDevnetAirdrop,
  useDevnetBalance,
  useDevnetTransfer,
  type TransferStage,
} from "../../hooks/useDevnetTransfer";
import {
  createTransferSchema,
  devnetExplorerTx,
  MAX_DEVNET_TRANSFER_SOL,
  type TransferFormValues,
  type TransferInput,
} from "../../lib/devnetTransfer";
import { card } from "./card";

const stages: TransferStage[] = ["signing", "sending", "confirming", "confirmed"];

export default function DevnetTransferPanel({ phantom }: { phantom: ReturnType<typeof usePhantom> }) {
  const { t } = useTranslation();
  const { provider, publicKey } = phantom;
  const balance = useDevnetBalance(publicKey);
  const airdrop = useDevnetAirdrop(publicKey);
  const transfer = useDevnetTransfer(provider, publicKey);

  const schema = useMemo(() => createTransferSchema(balance.data ?? 0), [balance.data]);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<TransferFormValues, unknown, TransferInput>({
    resolver: zodResolver(schema),
    values: { recipient: publicKey?.toBase58() ?? "", amount: 0.01 },
    resetOptions: { keepDirtyValues: true },
  });

  const onSubmit = (data: TransferInput) =>
    transfer.mutate(data, { onSuccess: () => reset({ recipient: data.recipient, amount: 0.01 }) });

  const errorText = (code?: string) =>
    code ? t(`web3lab.devnet.errors.${code}`, { max: MAX_DEVNET_TRANSFER_SOL, defaultValue: code }) : undefined;

  if (!publicKey) {
    return (
      <div className={card}>
        <h3 className="font-semibold mb-2">{t("web3lab.devnet.title")}</h3>
        <p className="text-sm text-muted-foreground">{t("web3lab.devnet.connect_first")}</p>
      </div>
    );
  }

  const busy = transfer.isPending;
  const activeIndex = stages.indexOf(transfer.stage);

  return (
    <div className={card}>
      <div className="flex items-center justify-between mb-2">
        <h3 className="font-semibold">{t("web3lab.devnet.title")}</h3>
        <span className="text-xs rounded-full px-2 py-0.5 bg-amber-500/15 text-amber-500">devnet</span>
      </div>
      <p className="text-xs text-muted-foreground mb-4">{t("web3lab.devnet.hint")}</p>

      <div className="flex items-center justify-between text-sm mb-4">
        <span className="text-muted-foreground">{t("web3lab.devnet.balance")}</span>
        <span className="font-mono tabular-nums">
          {balance.isPending ? "…" : balance.isError ? "—" : `${balance.data?.toFixed(4)} SOL`}
        </span>
      </div>

      <Button variant="secondary" size="sm" onClick={() => airdrop.mutate()} disabled={airdrop.isPending}>
        <Droplets className="size-4" />
        {airdrop.isPending ? t("web3lab.devnet.airdropping") : t("web3lab.devnet.airdrop")}
      </Button>
      {airdrop.isError && <p className="text-xs text-red-500 mt-2">{t("web3lab.devnet.airdrop_error")}</p>}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-3 mt-5" noValidate>
        <Input
          label={t("web3lab.devnet.recipient")}
          className="font-mono text-xs"
          {...register("recipient")}
          error={errorText(errors.recipient?.message)}
        />
        <Input
          label={t("web3lab.devnet.amount")}
          type="number"
          step="0.001"
          min="0"
          {...register("amount")}
          error={errorText(errors.amount?.message)}
        />
        <Button disabled={busy}>
          <Send className="size-4" /> {busy ? t(`web3lab.devnet.stage.${transfer.stage}`) : t("web3lab.devnet.send")}
        </Button>
      </form>

      {transfer.stage !== "idle" && (
        <ol className="flex gap-2 mt-4 text-xs" aria-label={t("web3lab.devnet.progress")}>
          {stages.map((s, i) => (
            <li
              key={s}
              className={`flex-1 rounded px-2 py-1 text-center ${
                i < activeIndex || transfer.stage === "confirmed"
                  ? "bg-signal/15 text-signal"
                  : i === activeIndex
                    ? "bg-primary/15 text-primary animate-pulse"
                    : "bg-muted text-muted-foreground"
              }`}
            >
              {t(`web3lab.devnet.stage.${s}`)}
            </li>
          ))}
        </ol>
      )}

      {transfer.isSuccess && (
        <a
          className="mt-3 inline-flex items-center gap-1 text-xs underline"
          href={devnetExplorerTx(transfer.data)}
          target="_blank"
          rel="noopener noreferrer"
        >
          <ExternalLink className="size-3" /> {t("web3lab.devnet.view_tx")}
        </a>
      )}
      {transfer.isError && <p className="mt-3 text-xs text-red-500 break-words">{transfer.error.message}</p>}
    </div>
  );
}
