# Post-hackathon product wedge decision

Date: 2026-12-11. This is the current strategic decision from competitive and technical analysis. Customer interviews have not yet been performed, so the decision is a bounded experiment rather than proof of willingness to pay.

## Decision

Use the public wallet scanner as the acquisition/demo surface, but do **not** make mass-consumer portfolio tracking the primary business. The post-hackathon wedge should be:

```text
Evidence-linked long-tail risk reports and monitoring APIs
for funds, DAOs, market makers, researchers, and wallet/security products.
```

## Why not a consumer wallet tracker?

- Jupiter Portfolio is already free, Solana-native, and broad.
- Multi-chain trackers already solve basic holdings and PnL.
- Consumers rarely pay for risk analysis until after a loss.
- Consumer acquisition would require broad protocol coverage, mobile distribution, and continuous support.

## Why risk reports and monitoring?

- Long-tail risk is recurring, not one-off.
- Funds/DAOs need documentation and audit trails, not just scores.
- Wallet/security products can embed risk intelligence rather than build it.
- Evidence-linked reports align with RiskGo's technical differentiation.
- Monitoring creates retention without requiring custody or trading execution.

## Product ladder

### Free/public

- single-wallet scan
- grouped long-tail/dust/unsupported exposure
- basic stress test
- methodology and attribution

### Paid/pro

- saved wallets and monitoring
- alerts for liquidity/route disappearance, concentration drift, and verification changes
- historical report comparison
- higher scan limits
- evidence bundle export

### B2B/API

- risk report API
- batch wallet monitoring
- token/portfolio risk webhooks
- custom evidence retention
- enterprise licensing review for data redistribution

## Validation questions for the first customer-discovery sprint

1. Who has the urgent budget: DAO treasury manager, fund risk officer, wallet provider, market maker, or researcher?
2. Is the buyer trying to avoid loss, satisfy compliance/internal review, or monitor positions continuously?
3. Is a point-in-time report enough, or is monitoring necessary?
4. Which evidence matters most: executable route, holder concentration, pool composition, authority metadata, or historical volatility?
5. Would they pay for API access, alerts, PDF/JSON reports, or a dashboard?
6. Does the intended output redistribute CoinGecko data in a way requiring custom licensing?

## Immediate post-hackathon validation experiment

The executable interview script, scoring rubric, decision gates, and evidence-log template now live in [`CUSTOMER_DISCOVERY_PLAN.md`](CUSTOMER_DISCOVERY_PLAN.md).


Interview 5 users across the following segments. This validation is a new post-decision experiment, not a claim that customer evidence already exists:

- 2 DAO/fund treasury operators
- 1 active long-tail trader
- 1 wallet/security product builder
- 1 crypto researcher/analyst

Show three artifacts:

1. live wallet scan
2. downloadable JSON report
3. monitoring alert mockup

Measure which artifact creates the strongest pull. Do not scale engineering until one buyer segment repeats the same urgent use case.

## Next-quarter roadmap implied by the wedge

### Weeks 1–2 after hackathon

- run the five-user discovery interviews
- validate whether monitoring or report export is the stronger paid artifact
- add scan throttling and asynchronous large-wallet scans
- decide whether Jupiter execution evidence needs a commercial/supported API path

### Weeks 3–6

- implement saved-wallet monitoring and diff alerts for one pilot segment
- add holder/authority/pool-age evidence if interviews confirm it is a buying criterion
- formalize evidence-bundle retention and licensing constraints
- evaluate Herdr-based critic agents against deterministic fixtures

### Weeks 7–12

- launch either a paid monitoring pilot or B2B report API pilot, not both at full depth
- measure weekly active monitored wallets, alert precision, report reuse, and willingness to pay
- expand multi-chain only if the Solana long-tail wedge shows repeatable pull

Kill criteria: if target users only want free portfolio tracking and no buyer values evidence retention, monitoring, or risk reporting, keep RiskGo as infrastructure/research rather than forcing a weak SaaS market.
