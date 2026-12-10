# RiskGo risk-model methodology v0.2

Status: hackathon validation model, not investment advice and not a calibrated institutional risk model.

## Numeric authority

RiskGo separates deterministic calculation from interpretation:

1. CoinGecko supplies wallet balances, token metadata, market data, top-pool metadata, and reserve/volume evidence.
2. Jupiter supplies optional exact-in executable-route quotes for the largest verified positions.
3. The deterministic TypeScript engine calculates scores, concentration, exit-impact inputs, and stress losses.
4. Committee findings and Workers AI reviewer claims are interpretations of deterministic outputs. They must link back to evidence IDs; agents cannot modify scores, prices, exit impact, or stress calculations.

## Asset inputs

Each normalized asset position contains:

- mint, symbol, decimals, amount, and token-account count
- CoinGecko price, value, reserve, volume, market cap/FDV, image, and 24h price change when available
- top-pool composition evidence when returned by CoinGecko
- Jupiter full-position route impact, tradability, and route labels when available
- verification status and asset class (`sol`, `stablecoin`, `major`, `long-tail`, `unknown`)

Unsupported assets are not assigned a fake zero risk. Missing price or market evidence is itself a risk input.

## Exit-impact hierarchy

RiskGo uses a hierarchy rather than pretending one data source is complete:

1. **Jupiter executable-route impact** for full-position exact-in quotes to USDC, when available.
2. **CoinGecko pool-derived impact** as a fallback when Jupiter does not return a route or is disabled.
3. **Unavailable/high-uncertainty treatment** when neither executable route nor pool composition exists.

The pool fallback is intentionally simple:

```text
single_pool_impact = position_token_amount / (position_token_amount + visible_pool_token_balance)
weighted_impact = reserve-weighted mean across visible pools
```

This is a constant-product-style approximation. It is not a complete router model and does not include multi-hop liquidity, CLMM tick distribution, oracle conversion, sanctions/tradability, transaction limits, or MEV.

## v0.2 calibration evidence

The first live benchmark on wallet `4kg8oh3jdNtn7j2wcS7TrUua31AgbLzDVkBZgTAe44aF` showed that the pool-only approximation can be very conservative:

- RAY pool-derived impact was small but still several times Jupiter's routed impact.
- compassSOL pool-derived impact was about 2.806%, while Jupiter routed the position through Sanctum Infinity and another venue with near-zero route price impact.
- SOL pool-derived impact was also higher than Jupiter's routed impact because CoinGecko's visible top-pool set did not represent the best executable route.
- GRUG, ADTv1, and DWH did not return tradable Jupiter routes despite having some CoinGecko price/reserve evidence.

Conclusion: CoinGecko pool data is a valuable independent fallback and coverage signal, but it is not sufficient as a best-execution estimate. v0.2 therefore uses Jupiter impact when available and treats no-route outcomes as a separate risk signal rather than silently assuming zero liquidity.

Detailed output: `docs/JUPITER_BENCHMARK.md`.

## Asset risk score

The asset score is bounded from 0 to 100. It is additive and explainable, with penalties for:

- unavailable price/token metadata
- high executable or fallback exit impact
- no executable Jupiter route
- low liquidity coverage
- low 24h volume relative to position size
- dominant-pool dependence
- high 24h price movement
- long-tail classification

Stablecoins, SOL, and major assets receive offsets because their market beta and execution depth are generally different from long-tail assets. These offsets are heuristic and must be recalibrated with more wallet/asset samples.

## Portfolio score

The portfolio score combines:

```text
value-weighted mean asset risk * 0.78
+ concentration penalty
+ unpriced/unverified data penalty
```

Concentration uses the Herfindahl-Hirschman Index of measured asset-value weights plus an additional top-position penalty above 35% and 50% portfolio share.

This is a screening score, not a probability of loss.

## Stress model

The interactive scenario has three inputs:

- market drawdown
- liquidity contraction
- stablecoin depeg

Asset loss is approximated as:

```text
market_loss = class_beta * market_drawdown
liquidity_loss = illiquidity_factor * liquidity_contraction * 0.65
depeg_loss = stablecoin_depeg for stablecoins, otherwise 0
total_loss = clamp(market_loss + liquidity_loss + depeg_loss, 0, 95%)
```

Class betas:

- stablecoin: 0 market beta
- SOL/major: 1.0
- long-tail: 1.35
- other/unknown: 1.2

Illiquidity uses executable/pool impact when available, subject to a small scenario floor because a liquidity-contraction scenario is not zero even when the current best route has near-zero impact. Current floors are heuristic: 1% stablecoins, 2% SOL/majors, 5% long-tail/other. Missing verification or liquidity evidence receives a high uncertainty factor.

## Known limitations

- Jupiter `priceImpactPct` is route-specific and may be zero even when oracle-price conversion differs.
- Jupiter route availability does not prove an asset is safe; it only proves that a route existed at observation time.
- CoinGecko top pools may omit relevant liquidity venues or multiple smaller pools.
- The model does not yet use holder concentration, mint/freeze authority, token program metadata, LP lock/burn state, or historical volatility.
- HHI treats all measured value equally and does not yet model correlations.
- Stress betas are placeholders until enough benchmark samples exist.
- A no-route result can reflect Jupiter indexing/policy rather than absolute untradability; the UI therefore says "no executable route" rather than "untradable asset."

## Calibration workflow

1. Record wallet and token-market fixtures.
2. Run the deterministic model and capture per-asset outputs.
3. Request full-position Jupiter quotes for the same amounts.
4. Compare pool-derived fallback impact with Jupiter route impact.
5. Record route labels and no-route cases.
6. Update weights only after reviewing residuals across multiple wallets, not from one sample.
7. Keep raw benchmark artifacts so score changes are auditable.

## Production direction

A production model should add:

- historical volatility and correlation matrices
- holder concentration and insider/cluster analysis
- mint/freeze authority and token-program risk
- liquidity lock/burn and pool-age analysis
- CLMM-aware slippage curves
- oracle deviation versus executable price
- time-weighted exit rather than instantaneous full-position exit
- per-venue liquidity coverage and routing constraints
