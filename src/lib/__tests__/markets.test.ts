// @vitest-environment node
import { describe, expect, it } from "vitest";
import { formatPercent, formatPrice, toMarketRows, toPricePoints, type MetaAndAssetCtxs } from "../markets";

const ctx = (markPx: string, prevDayPx: string, funding = "0.0000125", openInterest = "10", dayNtlVlm = "1000") => ({
  markPx,
  prevDayPx,
  funding,
  openInterest,
  dayNtlVlm,
});

const sample: MetaAndAssetCtxs = [
  {
    universe: [
      { name: "BTC", szDecimals: 5, maxLeverage: 40 },
      { name: "DOGE", szDecimals: 0, maxLeverage: 10 },
      { name: "SOL", szDecimals: 2, maxLeverage: 20 },
    ],
  },
  [ctx("110000", "100000"), ctx("0.2", "0.2"), ctx("180", "200", "-0.00001", "1000", "5000000")],
];

describe("toMarketRows", () => {
  it("joins universe and contexts by index and keeps the requested order", () => {
    const rows = toMarketRows(sample, ["SOL", "BTC"]);
    expect(rows.map((r) => r.coin)).toEqual(["SOL", "BTC"]);
  });

  it("derives change, funding APR and open interest in USD", () => {
    const [sol, btc] = toMarketRows(sample, ["SOL", "BTC"]);
    expect(btc.change24h).toBeCloseTo(0.1);
    expect(btc.fundingApr).toBeCloseTo(0.0000125 * 24 * 365);
    expect(btc.maxLeverage).toBe(40);
    expect(sol.change24h).toBeCloseTo(-0.1);
    expect(sol.openInterestUsd).toBe(180_000);
    expect(sol.volume24hUsd).toBe(5_000_000);
  });

  it("skips coins the venue does not list", () => {
    expect(toMarketRows(sample, ["BTC", "NOPE"]).map((r) => r.coin)).toEqual(["BTC"]);
  });
});

describe("toPricePoints", () => {
  it("parses closes and sorts by time", () => {
    expect(toPricePoints([{ t: 2, c: "2.5" }, { t: 1, c: "1.5" }])).toEqual([
      { t: 1, price: 1.5 },
      { t: 2, price: 2.5 },
    ]);
  });
});

describe("formatting", () => {
  it("scales price precision with magnitude", () => {
    expect(formatPrice(110234.7)).toBe("$110,235");
    expect(formatPrice(180.456)).toBe("$180.46");
    expect(formatPrice(0.000123456)).toBe("$0.0001235");
  });

  it("signs percentages", () => {
    expect(formatPercent(0.0123)).toBe("+1.23%");
    expect(formatPercent(-0.5, 1)).toBe("-50.0%");
  });
});
