/**
 * Dependency-free "latest block" readers (plain fetch + JSON-RPC), shared by the
 * home page's live panel and the Lab adapters. Keeping them out of ethers and
 * @solana/web3.js means the home page streams 7 chains without loading either.
 */
export async function jsonRpc<T>(url: string, method: string, params: unknown[] = []): Promise<T> {
  const res = await fetch(url, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
  });
  if (!res.ok) throw new Error(`${method} ${res.status}`);
  const body = (await res.json()) as { result?: T; error?: { message: string } };
  if (body.error) throw new Error(body.error.message);
  return body.result as T;
}

export const solanaSlot = (rpcUrl: string) => jsonRpc<number>(rpcUrl, "getSlot");

export const evmBlockNumber = async (rpcUrl: string) =>
  Number.parseInt(await jsonRpc<string>(rpcUrl, "eth_blockNumber"), 16);

export async function bitcoinTipHeight(apiUrl: string) {
  const res = await fetch(`${apiUrl}/blocks/tip/height`);
  if (!res.ok) throw new Error(`tip ${res.status}`);
  return Number(await res.text());
}
