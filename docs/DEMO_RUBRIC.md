# Hackathon demo rubric and three-minute script

Source: Superteam Earn Long Tail judging/submission language for Trading & Financial Markets. Judges look for usefulness, CoinGecko data at work, execution, meaningful Solana integration, and design/demo clarity.

## Rubric self-assessment

| Criterion | Evidence in RiskGo | Current gap |
|---|---|---|
| Usefulness | Answers recoverable-value/liquidity risk for long-tail Solana wallets | Needs real user feedback before product-market-fit claims |
| CoinGecko data at work | Wallet balances, token data, reserves, pool composition, price/volume/market metadata | Attribution link is present in product, README, video end card, and submission copy |
| Execution | Working React + Worker app, tests, fixtures, validation matrix, live scan, production deployment, Workers AI reviewer/critic loop | No critical execution gap for the MVP demo |
| Solana integration | Solana wallet scanning, SPL/Token-2022 fallback, Solana mints and executable routes | No wallet signing or transaction use; onchain-data usage is still meaningful |
| Design and demo | Dashboard, stress sliders, deterministic committee findings, Workers AI critic loop, evidence registry, report export, production screenshots, narrated demo artifact under 3 minutes | Human review is still recommended before final form submission |
| Safety/integrity | No configured credential values found in tracked files or git history during final audit; deterministic calculations; explicit caveats | No critical safety gap identified |

## Three-minute demo script

The recorded narration is in [`docs/demo/narration.txt`](demo/narration.txt). Approximate timing:

### 0:00–0:15 — problem

“Long-tail Solana portfolios can look valuable on paper while being difficult to exit. Portfolio trackers answer what you hold. RiskGo asks a different question: if liquidity disappears, how much can you actually recover?”

Show the landing page.

### 0:15–0:33 — live scan setup

“Here is a real Solana wallet with Raydium, compassSOL, SOL, long-tail tokens, LP remnants, dust, and unsupported mints.”

Load:

```text
4kg8oh3jdNtn7j2wcS7TrUua31AgbLzDVkBZgTAe44aF
```

### 0:33–0:48 — ingestion and enrichment

“While the scan runs, the worker paginates CoinGecko Solana wallet balances, enriches token mints with pool and market data, and checks executable route evidence through Jupiter.”

Point out that missing coverage becomes verification-risk evidence.

### 0:48–1:07 — scan result

Point out:

- measured portfolio value
- risk score/band
- top asset share and HHI
- default stress loss
- priced versus unverified assets

### 1:07–1:19 — long-tail grouping

“RiskGo does not hide dust and unsupported tokens. They are collapsed for readability but remain part of the risk model.”

Show core, long-tail, dust, and unsupported groups.

### 1:19–1:42 — asset drill-down

Open Raydium or compassSOL detail and point to:

- route impact
- impact source
- venue labels
- pool reserve/volume
- token balance composition

Then open an unsupported/no-route token.

### 1:42–1:57 — deterministic stress test

Move sliders:

- market drawdown to 50%
- liquidity contraction to 75%
- stablecoin depeg to 5%

“Numerical outputs are deterministic. They are not AI-generated predictions.”

### 1:57–2:19 — Workers AI critic loop

Show the Workers AI review panel:

- liquidity microstructure reviewer
- concentration/behavior reviewer
- data-quality reviewer
- adversarial critic
- accepted/rejected/conflicted dispositions
- evidence citations, latency, token usage, and model identity

“Agents can explain and challenge evidence, but cannot change the numbers.”

### 2:19–2:35 — evidence and reproducibility

Open evidence registry and download report.

“Every conclusion links back to upstream evidence: CoinGecko wallet balances, token and pool enrichment, executable-route quotes, the deterministic engine, and the Workers AI review digest.”

### 2:35–2:48 — close

“RiskGo is financial infrastructure for the long tail: no custody, no trading bot, no fake alpha. It gives wallet users, funds, and risk researchers a verifiable answer before liquidity disappears.”

## Recorded demo artifact

- Video: [`docs/demo/riskgo-demo.mp4`](demo/riskgo-demo.mp4)
- Duration: 2 minutes 49 seconds
- Narration source: [`docs/demo/narration.txt`](demo/narration.txt)
- Technical/frame validation: [`docs/DEMO_VALIDATION.md`](DEMO_VALIDATION.md)
- Visual source: production app at https://riskgo.calpa.workers.dev
- Review note: browser-side pacing is used to keep the scan-loading state visible; the displayed scan response is real production output, not a fabricated fixture.

## Submission checklist

- [x] Production URL works without local dependencies
- [x] Demo video is public and under 3 minutes
- [x] Public repo after final owner approval
- [x] README has setup steps and `.env.example`/`.dev.vars.example`
- [x] README has “How CoinGecko API is used”
- [x] README has “How Solana is used”
- [x] 2–4 screenshots or GIFs
- [x] CoinGecko attribution links to the official API page wherever data is shown
- [x] No leaked configured credential values found in tracked files or git history
- [x] No fabricated results in the documented validation matrix
- [x] One project, one track: Trading & Financial Markets
