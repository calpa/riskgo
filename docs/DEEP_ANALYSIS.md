# RiskGo deep analysis

This document preserves the initial PDCA analysis and product reasoning. Some “current gap” statements are historical and have since been resolved; use `README.md`, `docs/WALLET_VALIDATION.md`, `docs/JUPITER_BENCHMARK.md`, `docs/COMMITTEE_REVIEW.md`, and `docs/AGENT_REVIEW_VALIDATION.md` for current implementation status.

## 1. Product thesis

RiskGo is not a trading bot, DEX aggregator, or alpha-signal product. It is risk infrastructure for assets whose paper value can diverge sharply from recoverable value.

The core question:

> If market liquidity disappears, how much of a long-tail Solana portfolio can actually be recovered?

This is particularly relevant to the Long Tail hackathon because CoinGecko's advantage is breadth: tens of millions of tokens, long-tail markets, tokenized assets, and pool-level onchain data that are impractical to analyze manually.

## 2. Current validated implementation

Validated end-to-end on 2026-12-10 with a real Solana wallet:

- CoinGecko Analyst key works.
- `/onchain/wallets/{address}/balances?networks=solana` returned 36 holdings for the sample wallet.
- `/onchain/networks/solana/tokens/multi/{addresses}?include=top_pools&include_composition=true` returned detailed token and pool records.
- Live scan produced:
  - portfolio value: approximately $32.22
  - risk score: 47/100 moderate
  - top asset share: 44%
  - default stress loss: 35.9%
  - 10 priced assets and 26 unverified assets

This confirms the basic data path. It does not yet validate numerical accuracy against executable market quotes.

## 3. Key product risk assumptions

These assumptions need explicit validation:

1. **Liquidity is more actionable than volatility.** Users may already understand price volatility, but not exit cost or liquidity concentration.
2. **Evidence-linked analysis is more trustworthy than LLM-generated ratings.** Every claim should resolve to raw API/RPC evidence.
3. **Long-tail portfolios are dominated by verification and liquidity tail risk.** Spam, dust, unsupported markets, and shallow pools are first-order risk factors.
4. **A deterministic core is required.** LLMs can interpret and prioritize, but numerical risk computation must be reproducible.
5. **Solana usage can be meaningful without custody or trading.** Reading and analyzing Solana onchain state is substantive infrastructure use.

## 4. Technical gaps

### Data coverage

- Wallet balances endpoint currently fetches only the first page of up to 100 holdings.
- Token batching is capped at 100 mints locally and 50 or more per upstream request depending on plan/endpoint constraints.
- Detailed token/pool coverage is incomplete for obscure mints.
- NFT, compressed NFT, DeFi position, staked SOL, and LP positions are not modeled.
- Tokenized stocks/RWA are not yet a separate asset class.

### Risk model

- Exit impact uses a simplified AMM approximation from token balance in visible pools.
- No cross-check against Jupiter/Raydium/Orca executable quotes.
- Pool liquidity may not represent executable depth at the full position size.
- No historical volatility, correlation, or market-cap/liquidity regime calibration.
- Stablecoin depeg is user-controlled but not asset-specific.
- Concentration is measured only by asset value, not by correlated exposure or shared liquidity venues.

### Evidence and verification

- Evidence digests are computed in memory but not persisted.
- No downloadable evidence bundle or reproducible report.
- Finding-to-evidence mapping is still coarse.
- No timestamped snapshots or historical comparison.

### AI committee

- Current committee lenses are deterministic rule-based interpretations, not independent LLM agents.
- Herdr-style distributed execution and critic/reviewer loops are not integrated.
- No model-output verification, citation enforcement, or contradiction detection.

### UX

- Long wallets are cluttered by dust/spam positions.
- No grouping by verified, dust, unpriced, NFT-like, or LP-like exposure.
- No asset detail page/drawer with pool-level evidence.
- Dashboard remains below a large hero section after scanning.
- No report export or shareable snapshot.

### Infrastructure

- Solana RPC fallback remains unreliable on public endpoints.
- No cache or rate-limit-aware request scheduler.
- No observability dashboard beyond basic Workers logs/traces.
- No end-to-end tests with recorded API fixtures.

## 5. PDCA operating model

### Plan

Establish what is true before expanding scope.

Priority questions:

- Which CoinGecko fields are reliable enough for risk scoring?
- How close is estimated exit impact to executable Jupiter quotes?
- Which asset classes matter most for the hackathon narrative?
- What does the judge need to understand in three minutes?

### Do

Implement the smallest useful version of the validated model.

Priority outputs:

- accurate wallet ingestion
- credible liquidity/exit model
- explainable risk score
- clean dashboard and demo narrative
- reproducible evidence registry

### Check

Measure whether the implementation matches reality.

Priority checks:

- fixture-backed regression tests
- quote comparison against Jupiter or pool-specific executable routes
- live-wallet test matrix across empty, whale, spam-heavy, stablecoin-heavy, and LP-heavy wallets
- demo script timing and judge comprehension

### Act

Use measured gaps to refine the product.

Priority actions:

- recalibrate scoring weights
- hide or cluster spam/dust without hiding risk
- add monitoring/report exports where evidence shows value
- decide whether the post-hackathon product is a wallet tool, API, risk oracle, or enterprise reporting product

## 6. Hackathon positioning

Recommended track: **Trading & Financial Markets**.

AI is an implementation advantage, but the product value is financial risk infrastructure. The strongest demo narrative is:

1. Paste a Solana wallet.
2. Show measured paper value.
3. Reveal unverified long-tail exposure and liquidity concentration.
4. Run stress scenario.
5. Show evidence digest proving the conclusion is reproducible.

Avoid claiming that the model predicts price or measures true credit risk. The claim should be narrower and stronger: **RiskGo measures evidence-backed liquidity, concentration, verification, and recoverability risk.**

## 7. Open strategic questions

- Should RiskGo optimize for individual wallet users, DAOs, funds, or wallet/providers?
- Should output be a dashboard, API, alert system, or signed risk report?
- What is the acceptable use of CoinGecko data under a commercial license?
- Can pool composition data support reliable slippage estimation across AMM types?
- Should LLM agents be visible in the demo, or should they remain infrastructure behind deterministic outputs?
