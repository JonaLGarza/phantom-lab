# Phantom Lab

[![CI](https://github.com/JonaLGarza/phantom-lab/actions/workflows/ci.yml/badge.svg)](https://github.com/JonaLGarza/phantom-lab/actions/workflows/ci.yml) [![Deploy](https://github.com/JonaLGarza/phantom-lab/actions/workflows/deploy.yml/badge.svg)](https://github.com/JonaLGarza/phantom-lab/actions/workflows/deploy.yml)

Small, real integrations with the [Phantom](https://phantom.com) wallet across Solana, Bitcoin and five EVM chains, built with React, TypeScript and React Query. Mainnet is read-only; transfers only ever run on Solana devnet with test SOL.

**Live:** https://jonalgarza.github.io/phantom-lab/ · English and Spanish (`?lang=es`), light and dark themes.

## What's inside

1. **Solana mainnet**: injected-provider lifecycle (`usePhantom`: eager trusted reconnect, connect/disconnect, account changes), SOL balance, recent signatures, message signing, and live network stats (slot, TPS, epoch progress) polled with React Query.
2. **Perp markets**: live [Hyperliquid](https://hyperliquid.xyz) perpetuals, the venue behind Phantom Perps. One `metaAndAssetCtxs` request polled every 5s and narrowed with `select`; 24h of 15-minute candles with `keepPreviousData` while switching markets; a hand-rolled SVG chart with crosshair, keyboard support, tooltip and a screen-reader table.
3. **Multi-chain**: one `ChainAdapter` interface (`src/lib/chains`) and seven networks: Solana (`@solana/web3.js`), Bitcoin (Esplora API plus a hand-written BIP-173/BIP-350 bech32/bech32m validator for SegWit and Taproot) and Ethereum, Base, Polygon, BNB Chain and HyperEVM (`ethers`). Phantom's EVM provider handles accounts, `wallet_switchEthereumChain` and `personal_sign` with local `verifyMessage`; its Bitcoin provider exposes payment and ordinals accounts and BIP-322 signing. Adding a chain means adding an adapter.
4. **Devnet transfers**: a `react-hook-form` + `zod` form that builds a `SystemProgram.transfer`, has Phantom sign and send it, and tracks it through confirmation, with an airdrop button for test SOL.

## Project layout

```
src/
  App.tsx               page shell: header, language and theme toggles, footer
  components/lab/       the four panels and the price chart
  components/ui/        button and input primitives
  hooks/                usePhantom, useEvmWallet, useBitcoinWallet, React Query data hooks
  lib/                  Phantom provider access, chain adapters, Hyperliquid client, transfer builder, i18n
  locales/              en.json, es.json
  test/                 fake Phantom providers and a React Query test wrapper
e2e/                    Playwright + axe tests against the production build
```

Heavy dependencies are split out: `ethers` loads only with the multi-chain section and `@solana/web3.js`'s transaction code only with the devnet panel.

## Getting started

Requires Node 20+ and Yarn 1.

```bash
yarn install
yarn dev
```

Then open http://localhost:5173/phantom-lab/. Install the Phantom browser extension to try the wallet features; everything else works without it.

## Scripts

| Command | What it does |
| --- | --- |
| `yarn dev` | Vite dev server |
| `yarn build` | Type-check and build to `dist/` |
| `yarn preview` | Serve the build locally |
| `yarn lint` | ESLint |
| `yarn test` | Unit and component tests (Vitest + Testing Library) |
| `yarn test:coverage` | Same, with coverage thresholds (95% lines, 85% branches) |
| `yarn test:e2e` | Playwright + axe against `dist/` (run `yarn build` first) |

Unit tests cover the chain registry and address validation (including the official BIP-173/BIP-350 Bitcoin vectors), Hyperliquid transforms and formatting, transfer schema and transaction building, the wallet hooks against fake Phantom providers, and the transfer form. E2E covers every section, WCAG 2.2 AA with axe in both languages, the language and theme toggles, and the keyboard-operable chart, on desktop and mobile.

## CI and deployment

- **CI** (`.github/workflows/ci.yml`): lint, unit tests with coverage and the build, then end-to-end + axe, on every push and pull request.
- **Deploy** (`.github/workflows/deploy.yml`): builds and publishes `dist/` to GitHub Pages on every push to `main`. Pages must be set to deploy from **GitHub Actions** (Settings → Pages → Source).

## Origin

Extracted from the Web3 Lab in [JonaLGarza/porfolio](https://github.com/JonaLGarza/porfolio).
