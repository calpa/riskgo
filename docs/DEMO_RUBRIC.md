# Hackathon demo rubric and three-minute script

Source: Superteam Earn Long Tail judging/submission language for Trading & Financial Markets. Judges look for usefulness, CoinGecko data at work, execution, meaningful Solana integration, and design/demo clarity.

## Rubric self-assessment

| Criterion | Evidence in RiskGo | Current gap |
|---|---|---|
| Usefulness | Answers recoverable-value/liquidity risk for long-tail Solana wallets | Needs real user feedback |
| CoinGecko data at work | Wallet balances, token data, reserves, pool composition, price/volume/market metadata | Attribution link must be prominent everywhere |
| Execution | Working React + Worker app, tests, fixtures, validation matrix, live scan, production deployment | No critical execution gap for the MVP demo |
| Solana integration | Solana wallet scanning, SPL/Token-2022 fallback, Solana mints and executable routes | No wallet signing or transaction use; onchain-data usage is still meaningful |
| Design and demo | Dashboard, stress sliders, committee findings, evidence registry, report export, production screenshots, narrated 2:36 demo artifact | Needs owner review before final form submission |
| Safety/integrity | No configured credential values found in tracked files or git history during final audit; deterministic calculations; explicit caveats | No critical safety gap identified |

## Three-minute demo script

### 0:00–0:20 — problem

“Long-tail Solana portfolios can look valuable on paper while being impossible to exit. Portfolio trackers tell you what you hold. RiskGo asks a different question: if liquidity disappears, how much can you actually recover?”

Show the landing page.

### 0:20–0:55 — live scan

“Here is a real Solana wallet with Raydium, compassSOL, SOL, long-tail tokens, LP remnants, dust, and unsupported mints.”

Paste or load:

```text
4kg8oh3jdNtn7j2wcS7TrUua31AgbLzDVkBZgTAe44aF
```

Point out:

- measured portfolio value
- risk score/band
- top asset share
- default stress loss
- number of priced and unverified assets

### 0:55–1:35 — long-tail evidence

Open asset groups.

“RiskGo does not hide dust and unsupported tokens. They are collapsed for readability but remain part of the risk model. For verified assets, we drill into pool composition and executable-route evidence. CoinGecko supplies the market and pool data; Jupiter is used only as executable-route validation.”

Open RAY or compassSOL detail and point to:

- route impact
- impact source
- venue labels
- pool reserve/volume
- token balance composition

Then open an unsupported/no-route token.

### 1:35–2:10 — stress test

Move sliders:

- market drawdown to 50%
- liquidity contraction to 75%
- stablecoin depeg to 5%

“Numerical outputs are deterministic. The committee explains the evidence; it does not invent numbers. This separation is the core trust design.”

Point out scenario loss and largest contributors.

### 2:10–2:35 — evidence and reproducibility

Open evidence registry and download report.

“Every conclusion links back to upstream evidence: CoinGecko wallet balances, token and pool enrichment, executable-route quotes, and the deterministic engine version. The report can be downloaded as JSON.”

### 2:35–3:00 — close

“RiskGo is financial infrastructure for the long tail: no custody, no trading bot, no fake alpha. It gives wallet users, funds, and risk researchers a verifiable answer before liquidity disappears.”

## Recorded demo artifact

- Video: [`docs/demo/riskgo-demo.mp4`](demo/riskgo-demo.mp4)
- Duration: 2 minutes 36 seconds
- Narration source: [`docs/demo/narration.txt`](demo/narration.txt)
- Visual source: production app at https://riskgo.calpa.workers.dev
- Review note: browser-side pacing was used to keep the scan-loading state visible; the displayed scan response is real production output, not a fabricated fixture.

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
