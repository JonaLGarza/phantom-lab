import { vi } from "vitest";

type Handler = (...args: unknown[]) => void;

/** Minimal event emitter matching the shape of Phantom's injected providers. */
function emitter() {
  const handlers = new Map<string, Set<Handler>>();
  return {
    on: vi.fn((event: string, h: Handler) => {
      if (!handlers.has(event)) handlers.set(event, new Set());
      handlers.get(event)!.add(h);
    }),
    removeListener: vi.fn((event: string, h: Handler) => handlers.get(event)?.delete(h)),
    emit: (event: string, ...args: unknown[]) => handlers.get(event)?.forEach((h) => h(...args)),
  };
}

export const fakeKey = (base58: string) => ({ toBase58: () => base58 });

export function fakeSolanaProvider(opts: { rejectConnect?: boolean } = {}) {
  const events = emitter();
  const key = fakeKey("Fake1111111111111111111111111111111111111111");
  return {
    ...events,
    isPhantom: true,
    isConnected: false,
    publicKey: null,
    connect: vi.fn(async ({ onlyIfTrusted }: { onlyIfTrusted?: boolean } = {}) => {
      if (onlyIfTrusted || opts.rejectConnect) throw new Error("User rejected the request.");
      return { publicKey: key };
    }),
    disconnect: vi.fn(async () => events.emit("disconnect")),
    signMessage: vi.fn(async () => ({ signature: new Uint8Array([0xde, 0xad, 0xbe, 0xef]) })),
    signTransaction: vi.fn(async <T,>(tx: T) => tx),
    key,
  };
}

export function fakeEvmProvider(opts: { accounts?: string[]; chainId?: string } = {}) {
  const events = emitter();
  const state = { accounts: opts.accounts ?? [], chainId: opts.chainId ?? "0x1" };
  const request = vi.fn(async ({ method, params }: { method: string; params?: unknown[] }) => {
    switch (method) {
      case "eth_accounts":
        return state.accounts;
      case "eth_requestAccounts":
        state.accounts = ["0x00000000000000000000000000000000000000a1"];
        return state.accounts;
      case "eth_chainId":
        return state.chainId;
      case "wallet_switchEthereumChain":
        state.chainId = (params as [{ chainId: string }])[0].chainId;
        return null;
      default:
        throw new Error(`Unexpected method ${method}`);
    }
  });
  return { ...events, isPhantom: true, request };
}

export function fakeBitcoinProvider() {
  const events = emitter();
  const accounts = [
    { address: "bc1qw508d6qejxtdg4y5r3zarvary0c5xw7kv8f3t4", addressType: "p2wpkh", publicKey: "", purpose: "payment" },
    {
      address: "bc1p0xlxvlhemja6c4dqv22uapctqupfhlxm9h8z3k2e72q4k9hcz7vqzk5jj0",
      addressType: "p2tr",
      publicKey: "",
      purpose: "ordinals",
    },
  ];
  return {
    ...events,
    isPhantom: true,
    accounts,
    requestAccounts: vi.fn(async () => accounts),
    signMessage: vi.fn(async () => ({ signature: new Uint8Array([1, 2]), signedMessage: new Uint8Array() })),
  };
}
