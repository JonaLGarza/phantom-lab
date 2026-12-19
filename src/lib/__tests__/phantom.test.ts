// @vitest-environment node
import { describe, expect, it } from "vitest";
import { shortenAddress, toHex } from "../phantom";

describe("solana helpers", () => {
  it("shortens addresses keeping both ends", () => {
    expect(shortenAddress("7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU")).toBe("7xKX…gAsU");
    expect(shortenAddress("7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU", 6)).toBe("7xKXtg…osgAsU");
  });

  it("hex-encodes bytes with zero padding", () => {
    expect(toHex(new Uint8Array([0, 15, 255]))).toBe("000fff");
  });
});
