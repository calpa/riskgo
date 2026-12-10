# Superteam Earn submission copy

This file is copy-paste source material for the final Long Tail submission form. The demo video link below is already recorded, committed, and publicly accessible in this repository.

## Project name

RiskGo

## Tagline

Verifiable risk intelligence for long-tail Solana assets.

## Track

Trading & Financial Markets

## Live app

https://riskgo.calpa.workers.dev

## Real-wallet demo

https://riskgo.calpa.workers.dev/?wallet=4kg8oh3jdNtn7j2wcS7TrUua31AgbLzDVkBZgTAe44aF

## Deterministic demo

https://riskgo.calpa.workers.dev/?demo=1

## Repository

https://github.com/calpa/riskgo

The repository is public. Before publication, the final credential audit found no configured credential values in tracked files or git history.

## Demo video

Public repository video (2 minutes 49 seconds, narrated):

https://github.com/calpa/riskgo/blob/main/docs/demo/riskgo-demo.mp4

Narration source: `docs/demo/narration.txt`

Recommended before final submission: review the video once, then optionally upload the same MP4 to YouTube or Loom and replace the repository link with the streaming link.

## Short description

RiskGo scans a Solana wallet, reconciles token holdings with CoinGecko onchain market and pool evidence, validates exit cost with executable-route quotes where available, and quantifies liquidity, concentration, verification, and stress-loss risk through a deterministic risk engine. A bounded Workers AI reviewer and adversarial-critic loop then interprets the evidence without changing the deterministic numbers.

Instead of asking whether a token will go up, RiskGo asks a more useful risk question: if liquidity disappears, how much of the paper value can actually be recovered?

## Long description

Long-tail Solana portfolios can look valuable on paper while being difficult or impossible to exit. Conventional portfolio trackers show balances and prices, but often hide the difference between mark-to-market value and recoverable value under stress.

RiskGo is financial infrastructure for that gap. It scans a real Solana wallet without custody or signing, groups core positions, long-tail exposure, dust, LP remnants, and unsupported assets, then produces evidence-linked findings about liquidity, concentration, verification gaps, and scenario loss.

The production MVP includes:

- paginated CoinGecko Solana wallet-balance ingestion
- bounded token and pool enrichment for large wallets
- asset-level drill-down with reserve, volume, composition, coverage, and route evidence
- Jupiter exact-in executable-route validation for selected positions
- deterministic portfolio scoring and interactive stress testing
- a bounded Workers AI reviewer and adversarial-critic loop with evidence-citation validation
- explicit treatment of unsupported/unverified assets instead of hiding them
- evidence records with timestamps, endpoints, notes, and payload digests
- downloadable reproducible JSON reports
- a validation matrix covering retail wallets, institutional-scale wallets, operational accounts, program/mint edge cases, empty input, and malformed input

## How CoinGecko API is used

CoinGecko is the primary data source:

1. `GET /onchain/wallets/{address}/balances?networks=solana` reads native SOL and SPL holdings, price, value, reserve, and token metadata.
2. `GET /onchain/networks/solana/tokens/multi/{addresses}?include=top_pools&include_composition=true` enriches token mints with price, reserve, volume, market data, and pool composition.
3. Missing CoinGecko token or pool coverage is treated as explicit verification-risk evidence rather than being hidden.
4. Payload digests are exposed in the evidence registry so findings can be traced back to observed data.

Data provided by CoinGecko: https://www.coingecko.com/en/api

## How Solana is used

RiskGo analyzes real Solana wallet addresses and Solana-native asset behavior. It reads native SOL and SPL token positions through CoinGecko's Solana wallet endpoint, can fall back to Solana JSON-RPC balance and token-account queries, understands native SOL/WSOL and SPL token decimals, and evaluates Solana executable liquidity routes through Jupiter quote evidence.

RiskGo does not custody funds, sign transactions, or execute trades. Its Solana integration is focused on wallet state, token ownership, and executable market liquidity.

## Why this is useful

For long-tail assets, displayed portfolio value can overstate recoverable value because pool depth, route availability, concentration, and verification quality are uneven. RiskGo makes those risks visible before a user, fund, researcher, or risk operator mistakes paper value for exit liquidity.

## Screenshots

1. `docs/screenshots/landing.png` — landing page and scan entry point
2. `docs/screenshots/live-scan.png` — production scan of a real long-tail wallet with risk score, stress loss, grouped positions, committee findings, and evidence drill-down
3. `docs/screenshots/agent-review.png` — Workers AI reviewer/critic loop with claim dispositions, citations, latency, and token usage

## Validation evidence

- `docs/WALLET_VALIDATION.md` — production wallet validation matrix
- `docs/COVERAGE_MATRIX.md` — 486-asset CoinGecko coverage classification
- `docs/JUPITER_BENCHMARK.md` — institutional-scale executable-route benchmark
- `docs/JUPITER_BENCHMARK_RETAIL.md` — retail-wallet executable-route benchmark
- `docs/CALIBRATION_LOG.md` — model changes linked to measured benchmark residuals
- `docs/AGENT_REVIEW_VALIDATION.md` — Workers AI reviewer/critic production validation and token/latency bounds
- `docs/DEMO_VALIDATION.md` — technical/frame validation for the committed narrated demo video
- `docs/RISK_METHODOLOGY.md` — risk methodology and limitations

## Important disclaimer

RiskGo is analytics software, not financial advice. Stress output is a scenario model, not a market prediction. Executable-route availability is time-varying evidence and does not guarantee future liquidity.
