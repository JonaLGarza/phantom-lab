import type { ChainAdapter, ChainInfo } from "./types";
import { bitcoinTipHeight } from "./heights";
import { ENDPOINTS } from "./endpoints";

const API = ENDPOINTS.bitcoin;

export const bitcoinInfo: ChainInfo = {
  id: "bitcoin",
  name: "Bitcoin",
  family: "bitcoin",
  symbol: "BTC",
  heightLabel: "block",
  rpcUrl: API,
  explorerAddress: (a) => `https://mempool.space/address/${a}`,
};

// ---- BIP-173 (bech32) / BIP-350 (bech32m) -------------------------------
// Phantom generates Native SegWit (bc1q…, bech32) and Taproot (bc1p…, bech32m)
// addresses, so those are the formats validated here.

const CHARSET = "qpzry9x8gf2tvdw0s3jn54khce6mua7l";
const BECH32_CONST = 1;
const BECH32M_CONST = 0x2bc830a3;

function polymod(values: number[]): number {
  const GEN = [0x3b6a57b2, 0x26508e6d, 0x1ea119fa, 0x3d4233dd, 0x2a1462b3];
  let chk = 1;
  for (const v of values) {
    const top = chk >>> 25;
    chk = ((chk & 0x1ffffff) << 5) ^ v;
    for (let i = 0; i < 5; i++) if ((top >>> i) & 1) chk ^= GEN[i];
  }
  return chk >>> 0;
}

const hrpExpand = (hrp: string) => [
  ...[...hrp].map((c) => c.charCodeAt(0) >> 5),
  0,
  ...[...hrp].map((c) => c.charCodeAt(0) & 31),
];

/** Regroups 5-bit words into bytes; null if the padding is invalid. */
function fromWords(words: number[]): number[] | null {
  let acc = 0;
  let bits = 0;
  const out: number[] = [];
  for (const w of words) {
    acc = (acc << 5) | w;
    bits += 5;
    while (bits >= 8) {
      bits -= 8;
      out.push((acc >> bits) & 0xff);
    }
  }
  if (bits >= 5 || ((acc << (8 - bits)) & 0xff) !== 0) return null;
  return out;
}

export interface DecodedSegwit {
  version: number;
  program: number[];
  type: "p2wpkh" | "p2wsh" | "p2tr" | "segwit";
}

export function decodeSegwitAddress(address: string, hrp = "bc"): DecodedSegwit | null {
  if (address.length < 14 || address.length > 90) return null;
  if (address !== address.toLowerCase() && address !== address.toUpperCase()) return null;
  const lower = address.toLowerCase();
  const sep = lower.lastIndexOf("1");
  if (sep < 1 || lower.slice(0, sep) !== hrp || lower.length - sep - 1 < 6) return null;

  const data: number[] = [];
  for (const c of lower.slice(sep + 1)) {
    const v = CHARSET.indexOf(c);
    if (v === -1) return null;
    data.push(v);
  }

  const version = data[0];
  const check = polymod([...hrpExpand(hrp), ...data]);
  // Witness v0 must use bech32; v1+ (Taproot and later) must use bech32m.
  if (check !== (version === 0 ? BECH32_CONST : BECH32M_CONST)) return null;

  const program = fromWords(data.slice(1, -6));
  if (!program || version > 16 || program.length < 2 || program.length > 40) return null;
  if (version === 0 && program.length !== 20 && program.length !== 32) return null;

  const type =
    version === 0 ? (program.length === 20 ? "p2wpkh" : "p2wsh") : version === 1 && program.length === 32 ? "p2tr" : "segwit";
  return { version, program, type };
}

export const isValidBitcoinAddress = (address: string) => decodeSegwitAddress(address) !== null;

interface AddressStats {
  funded_txo_sum: number;
  spent_txo_sum: number;
}

/** Confirmed + mempool balance in BTC from an Esplora-style API response. */
export function balanceFromEsplora(body: { chain_stats: AddressStats; mempool_stats: AddressStats }): number {
  const sats = (s: AddressStats) => s.funded_txo_sum - s.spent_txo_sum;
  return (sats(body.chain_stats) + sats(body.mempool_stats)) / 1e8;
}

async function getJson<T>(url: string): Promise<T> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${res.status} ${res.statusText}`);
  return res.json() as Promise<T>;
}

export function createBitcoinAdapter(api = API): ChainAdapter {
  return {
    info: bitcoinInfo,
    getLatestHeight: () => bitcoinTipHeight(api),
    getBalance: async (address) => balanceFromEsplora(await getJson(`${api}/address/${address}`)),
    isValidAddress: isValidBitcoinAddress,
  };
}
