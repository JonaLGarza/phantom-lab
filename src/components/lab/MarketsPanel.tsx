import { useState } from "react";
import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useCandles, useMarkets } from "../../hooks/useMarkets";
import { formatCompactUsd, formatPercent, formatPrice } from "../../lib/markets";
import PriceChart from "./PriceChart";
import { card } from "./card";

function Change({ value }: { value: number }) {
  const up = value >= 0;
  const Icon = up ? ArrowUpRight : ArrowDownRight;
  return (
    <span className={`inline-flex items-center gap-0.5 tabular-nums ${up ? "text-signal" : "text-destructive"}`}>
      <Icon className="size-3" aria-hidden />
      {formatPercent(value)}
    </span>
  );
}

export default function MarketsPanel() {
  const { t } = useTranslation();
  const markets = useMarkets();
  const [coin, setCoin] = useState("SOL");
  const candles = useCandles(coin);
  const selected = markets.data?.find((m) => m.coin === coin);

  return (
    <div className={card}>
      <div className="flex flex-wrap items-baseline justify-between gap-2 mb-1">
        <h3 className="font-semibold">{t("web3lab.markets.title")}</h3>
        <span className="flex items-center gap-2 text-xs text-muted-foreground">
          <span
            className={`h-2 w-2 rounded-full ${markets.isError ? "bg-red-500" : markets.isFetching ? "bg-amber-400 animate-pulse" : "bg-signal"}`}
          />
          {markets.isError
            ? t("web3lab.network.error")
            : markets.dataUpdatedAt
              ? new Date(markets.dataUpdatedAt).toLocaleTimeString()
              : t("web3lab.loading")}
        </span>
      </div>

      {selected && (
        <div className="flex items-baseline gap-3 mb-3">
          <span className="text-2xl font-semibold font-mono tabular-nums">{formatPrice(selected.price)}</span>
          <Change value={selected.change24h} />
          <span className="text-xs text-muted-foreground">{coin}-PERP, 24h</span>
        </div>
      )}

      <PriceChart
        points={candles.data ?? []}
        label={t("web3lab.markets.chart_label", { coin })}
        keyboardHint={t("web3lab.markets.chart_keys")}
        dimmed={candles.isPlaceholderData}
      />
      {candles.isError && <p className="text-xs text-red-500 mt-2">{t("web3lab.network.error")}</p>}

      <div className="mt-5 overflow-x-auto" tabIndex={0} role="region" aria-label={t("web3lab.markets.title")}>
        <table className="w-full text-sm">
          <thead>
            <tr className="text-xs text-muted-foreground text-left">
              <th className="py-2 font-normal">{t("web3lab.markets.market")}</th>
              <th className="py-2 font-normal text-right">{t("web3lab.markets.price")}</th>
              <th className="py-2 font-normal text-right">24h</th>
              <th className="py-2 font-normal text-right hidden sm:table-cell">
                <abbr title={t("web3lab.markets.funding_hint")}>{t("web3lab.markets.funding")}</abbr>
              </th>
              <th className="py-2 font-normal text-right hidden md:table-cell">{t("web3lab.markets.oi")}</th>
              <th className="py-2 font-normal text-right hidden md:table-cell">{t("web3lab.markets.volume")}</th>
            </tr>
          </thead>
          <tbody>
            {markets.isPending && !markets.isError ? (
              <tr>
                <td colSpan={6} className="py-3 text-muted-foreground">{t("web3lab.loading")}</td>
              </tr>
            ) : (
              markets.data?.map((m) => (
                <tr
                  key={m.coin}
                  className={`border-t border-border cursor-pointer hover:bg-muted/40 ${m.coin === coin ? "bg-muted/50" : ""}`}
                  onClick={() => setCoin(m.coin)}
                >
                  <td className="py-2">
                    <button
                      type="button"
                      className="font-medium text-left"
                      aria-pressed={m.coin === coin}
                      onClick={() => setCoin(m.coin)}
                    >
                      {m.coin}
                      <span className="ml-1 text-xs text-muted-foreground">{m.maxLeverage}x</span>
                    </button>
                  </td>
                  <td className="py-2 text-right font-mono tabular-nums">{formatPrice(m.price)}</td>
                  <td className="py-2 text-right"><Change value={m.change24h} /></td>
                  <td className="py-2 text-right font-mono tabular-nums hidden sm:table-cell">{formatPercent(m.fundingApr, 1)}</td>
                  <td className="py-2 text-right font-mono tabular-nums hidden md:table-cell">{formatCompactUsd(m.openInterestUsd)}</td>
                  <td className="py-2 text-right font-mono tabular-nums hidden md:table-cell">{formatCompactUsd(m.volume24hUsd)}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-muted-foreground mt-3">{t("web3lab.markets.source")}</p>
    </div>
  );
}
