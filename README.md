# RiskGo

Verifiable risk intelligence for long-tail Solana assets.

RiskGo scans a Solana wallet, reconciles token holdings with CoinGecko onchain market and pool evidence, then quantifies liquidity, concentration, verification, and stress-loss risk through a deterministic risk engine. The product thesis is financial infrastructure rather than another trading bot: **if liquidity disappears, how much of the paper value can actually be recovered?**

Built for the CoinGecko API × Superteam Long Tail Solana Hackathon.

## Current status

Working MVP:

- React + Vite frontend
- Cloudflare Worker API
- CoinGecko Analyst wallet-balance integration
- CoinGecko Solana token/pool enrichment
- Solana RPC fallback for wallet token accounts
- Deterministic concentration, liquidity, exit-impact, and stress-test scoring
- Evidence-linked risk findings and demo portfolio
- Shareable wallet scan URLs such as `/?wallet=<solana-address>`

## Quick start

```bash
npm install
cp .dev.vars.example .dev.vars
```

Edit `.dev.vars`:

```bash
COINGECKO_API_KEY=your_analyst_or_pro_api_key
# Optional but recommended for production fallback:
# SOLANA_RPC_URL=https://your-private-solana-rpc-endpoint
```

Run locally:

```bash
npm run dev -- --host 127.0.0.1
```

Open:

```text
http://127.0.0.1:5173/?demo=1
```

Live sample scan:

```text
http://127.0.0.1:5173/?wallet=4kg8oh3jdNtn7j2wcS7TrUua31AgbLzDVkBZgTAe44aF
```

## Verification

```bash
npm run typecheck
npm test
npm run build
```

## Architecture

```text
React dashboard
  └── /api/analyze
        ├── CoinGecko wallet balances: /onchain/wallets/{address}/balances
        ├── CoinGecko token/pool data: /onchain/networks/solana/tokens/multi/{addresses}
        ├── optional Solana RPC fallback: getBalance + getTokenAccountsByOwner
        └── deterministic risk engine
              ├── liquidity coverage
              ├── pool concentration
              ├── AMM-style exit impact estimate
              ├── portfolio HHI concentration
              ├── verification gaps
              └── stress-test loss estimate
```

## Important caveats

- Analytics only; not financial advice.
- Stress output is a scenario model, not a market prediction.
- CoinGecko data usage must remain within the applicable API license. The hackathon key must not be used for unauthorized data resale.
- Public Solana RPC endpoints can block serverless egress. Configure a private RPC endpoint for production-grade fallback.
- Never commit `.dev.vars` or API keys.

## Deep analysis

See [docs/DEEP_ANALYSIS.md](docs/DEEP_ANALYSIS.md).
