// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";
import { bitcoinTipHeight, evmBlockNumber, jsonRpc, solanaSlot } from "../chains/heights";

const respond = (body: unknown, ok = true, text?: string) =>
  vi.fn(async () => ({ ok, status: ok ? 200 : 503, json: async () => body, text: async () => text ?? "" }));

afterEach(() => vi.unstubAllGlobals());

describe("JSON-RPC height readers", () => {
  it("sends a JSON-RPC 2.0 POST and returns the result", async () => {
    const fetch = respond({ jsonrpc: "2.0", id: 1, result: 42 });
    vi.stubGlobal("fetch", fetch);
    await expect(solanaSlot("https://rpc.example")).resolves.toBe(42);
    const [url, init] = fetch.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://rpc.example");
    expect(JSON.parse(init.body as string)).toMatchObject({ jsonrpc: "2.0", method: "getSlot" });
  });

  it("decodes hex EVM block numbers", async () => {
    vi.stubGlobal("fetch", respond({ result: "0x1b4" }));
    await expect(evmBlockNumber("https://evm.example")).resolves.toBe(436);
  });

  it("reads the Bitcoin tip as plain text", async () => {
    vi.stubGlobal("fetch", respond(null, true, "979708"));
    await expect(bitcoinTipHeight("https://api.example")).resolves.toBe(979708);
  });

  it("surfaces HTTP and RPC errors", async () => {
    vi.stubGlobal("fetch", respond({}, false));
    await expect(jsonRpc("https://rpc.example", "getSlot")).rejects.toThrow(/503/);
    vi.stubGlobal("fetch", respond({ error: { message: "rate limited" } }));
    await expect(jsonRpc("https://rpc.example", "getSlot")).rejects.toThrow("rate limited");
  });
});
