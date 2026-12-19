// @vitest-environment node
import { describe, expect, it } from "vitest";
import { toNetworkStats } from "../useSolanaQueries";

describe("toNetworkStats", () => {
  it("averages TPS across samples and computes epoch progress", () => {
    const stats = toNetworkStats({ absoluteSlot: 1000, epoch: 7, slotIndex: 108_000, slotsInEpoch: 432_000 }, [
      { numTransactions: 6000, samplePeriodSecs: 60 },
      { numTransactions: 12000, samplePeriodSecs: 60 },
    ]);
    expect(stats).toEqual({ slot: 1000, epoch: 7, epochProgress: 0.25, tps: 150 });
  });

  it("handles empty samples", () => {
    expect(toNetworkStats({ absoluteSlot: 1, epoch: 0, slotIndex: 0, slotsInEpoch: 10 }, []).tps).toBe(0);
  });
});
