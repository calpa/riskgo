# Risk-model calibration log

## v0.1 — initial hackathon heuristic

- Pool-derived constant-product-style impact was the primary exit-cost estimate.
- CoinGecko top-pool composition was treated as the main liquidity evidence.

Problem found: this is a venue-incomplete upper-bound approximation. It can overstate best executable impact when routers aggregate liquidity across multiple venues.

## v0.2 — executable-route-first evidence hierarchy

Date: 2026-12-10.

Measured evidence:

- Retail wallet benchmark: `docs/JUPITER_BENCHMARK_RETAIL.md`
- Institutional-scale benchmark: `docs/JUPITER_BENCHMARK.md`

Key observations:

1. compassSOL had a pool-derived impact around 2.806% but a near-zero Jupiter routed impact because execution used Sanctum Infinity plus another venue.
2. SOL and RAY pool-only estimates were also higher than routed impact in the retail sample.
3. In the institutional-scale benchmark, pool-only impacts for very large positions approached 95–100%, while Jupiter aggregate-route impacts were generally near or below 1% for liquid majors.
4. Several assets returned explicit no-route/token-not-tradable outcomes, demonstrating that route absence is a separate evidence signal.

v0.2 changes:

- Jupiter exact-in full-position route impact is used as primary exit-impact evidence when available.
- CoinGecko pool-derived impact remains in `poolExitImpactPct` as fallback and benchmark evidence.
- No-route outcomes add 6 points when some pool evidence exists and 14 points when no compositional evidence exists.
- `exitImpactSource` is exported so users can tell whether impact is Jupiter-derived, pool-derived, or unavailable.
- The report model version is `deterministic-risk-engine-v0.2`.

Intentional non-changes:

- Stress betas were not recalibrated because one retail wallet and one institutional wallet are insufficient samples.
- HHI/concentration weights were not changed because executable liquidity does not remove portfolio concentration risk.
- Jupiter impact is not treated as a guarantee; it is a point-in-time route quote and does not include market reaction, operational constraints, or future liquidity.
- A small stress-scenario liquidity floor was added so a current zero-impact quote does not imply zero sensitivity to a future liquidity-contraction scenario. This floor is a conservative model-integrity correction, not yet a statistically calibrated weight.

Regression evidence:

- `src/lib/risk.test.ts` compares the same asset with and without executable-route evidence. Pool evidence is retained while effective exit impact changes.
- Fixture tests keep Jupiter disabled so CoinGecko ingestion remains deterministic offline.

## Remaining calibration work

A statistically meaningful v0.3 requires:

- at least 30 independent assets across liquid majors, LSTs, memecoins, inactive pools, and unsupported mints
- repeated quotes across time to estimate variance rather than one-point error
- expert-ranked pairwise ordering for cases where executable quotes are unavailable
- separation of oracle-price deviation from route price impact
- explicit uncertainty bands rather than false single-number precision
