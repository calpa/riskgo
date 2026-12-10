# Competitive positioning

Date: 2026-12-10. Sources are public product/comparison pages; market status changes quickly and should be rechecked before external publication.

## Relevant competitor landscape

### Jupiter Portfolio

- Strong Solana-native portfolio product after Jupiter absorbed the Sonar Watch team/product direction.
- Reads public Solana addresses without signatures.
- Tracks holdings, yield, airdrops, and PnL.
- Free and likely the default consumer comparison point.

RiskGo differentiation: Jupiter Portfolio is primarily portfolio accounting/discovery. RiskGo focuses on adverse liquidity, verification gaps, executable exit evidence, stress scenarios, and evidence-linked risk findings.

### Step Finance

- Historically the deepest Solana DeFi dashboard with broad protocol integrations.
- Public 2026 comparison sources disagree or reflect rapid change: one notes shutdown after a treasury hack; another still describes the app as reachable. This uncertainty itself should be treated as market validation that portfolio infrastructure is fragile.

RiskGo differentiation: narrower scope, no need to replicate every protocol position. RiskGo can focus on evidence quality and liquidation risk rather than being a complete portfolio dashboard.

### Birdeye

- Strong token analytics, market data, charting, wallet/trader intelligence, and API coverage.
- Especially strong for traders analyzing individual tokens.

RiskGo differentiation: portfolio-level stress and recoverable-value analysis rather than token charting or trading discovery. RiskGo can use asset-level market evidence but outputs portfolio decisions.

### De.Fi

- Portfolio tracking plus security/approval scanning and audit/rekt databases.
- Strong security orientation.

RiskGo differentiation: De.Fi emphasizes contract/approval/security hygiene; RiskGo emphasizes financial liquidity risk, concentration, exit cost, and scenario loss.

### CleanSky, Zerion, Zapper, Rotki, Nansen Portfolio, CoinStats

- Multi-chain portfolio and analytics products.
- Some include privacy, behavioral, or broad risk metrics.

RiskGo differentiation: Solana long-tail depth, executable-route validation, and open evidence registry. Multi-chain products optimize breadth; RiskGo optimizes verifiable adverse-liquidity analysis.

### DEX Screener, trading terminals, and alpha tools

- Optimize discovery, speed, and trading.
- Often answer “what should I buy?” or “what is moving?”

RiskGo intentionally answers a different question: **what is the paper value actually worth under adverse exit conditions?**

## Positioning statement

RiskGo is not another portfolio tracker and not another trading terminal. It is a **risk-evidence layer for Solana long-tail portfolios**.

```text
Portfolio trackers: what do I hold?
Token terminals: what is moving?
Security scanners: what can attack me?
RiskGo: what can I actually recover when liquidity disappears?
```

## Defensible wedge

1. **Evidence-linked output:** every finding references upstream payload digests and deterministic engine evidence.
2. **Executable exit evidence:** Jupiter full-position route quotes complement CoinGecko market/pool data.
3. **Long-tail negative space:** unsupported mints, dust, spam, and missing pool evidence remain visible as risk instead of being hidden.
4. **Institutional edge cases:** large wallets, vaults, and operational accounts receive explicit truncation/inventory warnings.
5. **Scenario-first UX:** users can manipulate market drawdown, liquidity contraction, and stablecoin depeg assumptions.

## Weaknesses to acknowledge

- Jupiter Portfolio is free and already has stronger broad DeFi-position coverage.
- Birdeye has stronger token-level real-time data and trader analytics.
- RiskGo does not yet understand every LP, lending, staking, perp, or claimable position type.
- A risk score can appear falsely precise unless methodology and uncertainty are visible.
- Public users may not understand why unsupported assets matter if they have no measured value.

## Explicitly deprioritized features

Based on this analysis, RiskGo should **not** prioritize:

1. broad protocol-by-protocol DeFi position accounting beyond the current wallet/token model
2. a consumer mobile portfolio app for the hackathon
3. token-discovery/alpha-feed UX
4. automated trading or execution
5. multi-chain expansion before Solana long-tail risk quality is validated

## Hackathon implication

Do not compete on portfolio completeness. Demo one sharp workflow:

1. paste wallet
2. reveal hidden long-tail/unsupported exposure
3. compare paper value to stressed recoverable value
4. drill into evidence
5. export reproducible report

That workflow is specific enough to be memorable and feasible within the hackathon.
