# RiskGo

**Verifiable risk intelligence for long-tail Solana assets.**

Live app: https://riskgo.calpa.workers.dev

RiskGo scans a Solana wallet, reconciles token holdings with CoinGecko onchain market and pool evidence, validates exit cost with executable-route quotes where available, then quantifies liquidity, concentration, verification, and stress-loss risk through a deterministic risk engine.

The product thesis is financial infrastructure rather than another trading bot:

> If liquidity disappears, how much of the paper value can actually be recovered?

Built for the CoinGecko API × Superteam Long Tail Solana Hackathon, Trading & Financial Markets track.

![RiskGo live scan](docs/screenshots/live-scan.png)

![RiskGo landing page](docs/screenshots/landing.png)

![Workers AI critic loop](docs/screenshots/agent-review.png)

## Demo paths

Narrated demo video (2 minutes 49 seconds):

```text
https://github.com/calpa/riskgo/blob/main/docs/demo/riskgo-demo.mp4
```

Production landing page:

```text
https://riskgo.calpa.workers.dev
```

Real wallet scan:

```text
https://riskgo.calpa.workers.dev/?wallet=4kg8oh3jdNtn7j2wcS7TrUua31AgbLzDVkBZgTAe44aF
```

Deterministic demo portfolio:

```text
https://riskgo.calpa.workers.dev/?demo=1
```

## What the MVP does

- Scans a Solana wallet without custody or signing
- Groups core, long-tail, dust, and unsupported/unverified positions
- Shows portfolio value, risk score, HHI concentration, top asset share, and default stress loss
- Drills into asset-level evidence, pool composition, route venues, and verification gaps
- Uses Jupiter exact-in full-position quotes as executable exit evidence where available
- Provides interactive market-drawdown, liquidity-contraction, and stablecoin-depeg stress controls
- Links committee findings to evidence records and payload digests
- Runs a bounded Workers AI reviewer + adversarial-critic loop that must cite valid evidence IDs
- Exports a reproducible JSON risk report, including agent-review digests and claim dispositions
- Explicitly warns when large wallets are truncated or represent vault/operational inventory rather than user ownership

## How CoinGecko API is used

CoinGecko is the primary data source, not a decorative integration:

1. `GET /onchain/wallets/{address}/balances?networks=solana` reads native SOL and SPL holdings, price, value, reserve, and token metadata.
2. `GET /onchain/networks/solana/tokens/multi/{addresses}?include=top_pools&include_composition=true` enriches token mints with price, reserve, volume, market data, and pool composition.
3. Missing CoinGecko token/pool coverage is treated as explicit verification-risk evidence instead of being hidden.
4. Payload digests are exposed in the evidence registry so findings can be traced back to observed data.

Data attribution: [Data provided by CoinGecko](https://www.coingecko.com/en/api).

## How Solana is used

- The input is a real Solana wallet address.
- The primary scan reads Solana holdings through CoinGecko's Solana wallet-balance endpoint.
- If that endpoint is unavailable, the Worker can fall back to Solana JSON-RPC `getBalance` and `getTokenAccountsByOwner` for SPL Token and Token-2022 programs.
- Token mints, native SOL/WSOL behavior, SPL token decimals, and Solana executable liquidity routes are part of the risk model.
- No custody, signing, automated trading, or proprietary smart contract is required for the MVP.

## Architecture

```text
React dashboard
  └── /api/analyze on Cloudflare Workers
        ├── CoinGecko wallet balances, paginated and bounded
        ├── CoinGecko token/pool enrichment, chunked at 50 mints
        ├── Jupiter exact-in executable-route quotes for top verified positions
        ├── optional Solana RPC fallback
        ├── deterministic TypeScript risk engine
        │     ├── executable/pool exit-impact evidence
        │     ├── liquidity coverage
        │     ├── dominant-pool dependence
        │     ├── portfolio HHI concentration
        │     ├── verification gaps
        │     └── stress-test loss estimate
        └── bounded Workers AI review loop
              ├── liquidity microstructure reviewer
              ├── concentration/behavior reviewer
              ├── data-quality reviewer
              ├── adversarial critic
              └── deterministic citation validation
```

## Quick start

```bash
npm install
cp .dev.vars.example .dev.vars
```

Edit `.dev.vars`:

```bash
COINGECKO_API_KEY=your_analyst_or_pro_api_key
COINGECKO_BASE_URL=https://pro-api.coingecko.com/api/v3
# Optional fallback:
# SOLANA_RPC_URL=https://your-private-solana-rpc-endpoint
# Optional escape hatch for Workers AI review:
# AGENT_REVIEW_ENABLED=false
```

The Workers AI reviewer/critic loop uses the `AI` binding declared in `wrangler.jsonc`; no model-provider secret is required.

Run locally:

```bash
npm run dev -- --host 127.0.0.1
```

Open:

```text
http://127.0.0.1:5173/?demo=1
```

## Verification

```bash
npm run typecheck
npm test
npm run build
```

Current regression coverage includes:

- deterministic risk-engine unit tests
- worker parsing/normalization tests
- Workers AI citation-validation and failure-fallback tests
- recorded CoinGecko fixture tests with no network access
- hostile stress-input bounds tests
- Jupiter executable-quote benchmark script
- multi-wallet live validation matrix

Useful validation commands:

```bash
node scripts/benchmark-jupiter.mjs /tmp/riskgo-live.json docs/JUPITER_BENCHMARK.md
node scripts/run-validation-matrix.mjs https://riskgo.calpa.workers.dev docs/WALLET_VALIDATION.md
```


## Deployment

Cloudflare deployment uses the pinned local Wrangler version:

```bash
npm run build
npx wrangler deploy --secrets-file .dev.vars
```

`.dev.vars` is used only as the local secret-upload source and is ignored by git. Never commit real secrets. Production smoke checks:

```bash
curl https://riskgo.calpa.workers.dev/api/health
curl https://riskgo.calpa.workers.dev/api/demo
curl -X POST https://riskgo.calpa.workers.dev/api/analyze \
  -H 'content-type: application/json' \
  -d '{"address":"4kg8oh3jdNtn7j2wcS7TrUua31AgbLzDVkBZgTAe44aF"}'
```

## Documentation

- [Deep analysis and PDCA operating model](docs/DEEP_ANALYSIS.md)
- [Risk methodology](docs/RISK_METHODOLOGY.md)
- [Jupiter executable-quote benchmark](docs/JUPITER_BENCHMARK.md)
- [Risk-model calibration log](docs/CALIBRATION_LOG.md)
- [Report schema](docs/REPORT_SCHEMA.md)
- [Solana wallet validation matrix](docs/WALLET_VALIDATION.md)
- [CoinGecko constraints and licensing notes](docs/DATA_CONSTRAINTS.md)
- [CoinGecko Solana coverage matrix](docs/COVERAGE_MATRIX.md)
- [Competitive positioning](docs/COMPETITIVE_POSITIONING.md)
- [Demo rubric and three-minute script](docs/DEMO_RUBRIC.md)
- [Demo video validation](docs/DEMO_VALIDATION.md)
- [Submission copy](docs/SUBMISSION.md)
- [Post-hackathon product wedge](docs/PRODUCT_WEDGE.md)
- [Customer discovery plan](docs/CUSTOMER_DISCOVERY_PLAN.md)
- [Committee and agent-review architecture](docs/COMMITTEE_REVIEW.md)
- [Workers AI agent-review validation](docs/AGENT_REVIEW_VALIDATION.md)
- [Production hardening](docs/PRODUCTION_HARDENING.md)

## Important caveats

- Analytics only; not financial advice.
- Stress output is a scenario model, not a market prediction.
- Executable-route availability is time-varying evidence, not a guarantee of future liquidity.
- Workers AI outputs are interpretive review claims, not numerical authority; deterministic TypeScript outputs control scores and stress results.
- CoinGecko data usage must remain within the applicable API license. The hackathon key must not be used for unauthorized data resale or redistribution.
- Public Solana RPC endpoints can block serverless egress. Configure a private RPC endpoint for production-grade fallback.
- Never commit `.dev.vars`, `.env`, or API keys.
