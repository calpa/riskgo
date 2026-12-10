# Customer discovery plan for RiskGo

Date: 2026-12-11.

This is an executable validation plan for issue #17. It does not claim that customer validation has already happened.

## Decision to validate

Provisional wedge: evidence-linked long-tail risk reports and monitoring APIs for funds, DAOs, market makers, researchers, and wallet/security products. The public scanner is an acquisition/demo surface, not assumed to be the paid product.

## Recruiting target

Interview 5 people before expanding post-hackathon scope:

| Segment | Count | Example recruiting source | Urgent pain hypothesis |
|---|---:|---|---|
| DAO/fund treasury operator | 2 | Solana DAO Discords, prior hackathon network, treasury tooling communities | must justify or monitor risky treasury exposure |
| Active long-tail trader | 1 | Solana trading communities | has personally been unable to exit illiquid positions |
| Wallet/security product builder | 1 | wallet teams, security tooling builders | wants embeddable risk signals without building data pipeline |
| Crypto researcher/analyst | 1 | research newsletters, onchain analysts | needs defensible evidence for published risk calls |

Do not count friends giving unstructured encouragement as validation. A useful interview must include a concrete past incident or current workflow.

## Interview rules

- 20–30 minutes per interview.
- Do not pitch first. Ask about the last time they handled long-tail/illiquid exposure.
- Show artifacts only after the problem interview: live scan, JSON report, monitoring-alert mockup.
- Record exact words for loss, compliance, monitoring, and evidence requirements.
- Do not ask “would you use this?” Ask what they currently do, what it costs, and what they would remove.

## Script

### Past behavior

1. Tell me about the last time a wallet or treasury you managed held a token that was hard to value or exit.
2. What did you do next? What tools did you open?
3. What did you need to prove to yourself, a team, investors, or a community?
4. What happened because liquidity, verification, or concentration was hard to measure?

### Workflow and budget

5. Who owns this problem internally?
6. How often do you review illiquid/long-tail exposure?
7. What do you currently pay for portfolio, risk, data, or monitoring tools?
8. What would happen if you missed a route disappearance or liquidity collapse?

### Artifact reaction

Show the live scan, report JSON, and alert mockup. For each:

9. What decision would this help you make?
10. What evidence is missing before you would trust it?
11. Would you use it once, weekly, or continuously?
12. Is evidence provenance a must-have, a nice-to-have, or irrelevant?

### Buying signal

13. If this were available as a report, monitoring dashboard, or API, which one best fits your workflow?
14. Who would approve payment?
15. What would you pay for today if the output were reliable?
16. Can we contact you for a pilot if monitoring/report export is implemented?

## Scorecard

Score each interview independently before discussing it:

| Criterion | 0 | 1 | 2 |
|---|---|---|---|
| Pain frequency | no recurring pain | occasional manual review | weekly/daily active pain |
| Loss/compliance impact | curiosity only | operational inconvenience | financial loss, incident, or formal review risk |
| Evidence requirement | irrelevant | interesting | required for trust/workflow |
| Output fit | no clear fit | one artifact useful | repeated pull for report/API/monitoring |
| Budget/authority | no idea | influencer or user | buyer or direct budget access |
| Pilot signal | no follow-up | agrees to hear more | agrees to concrete pilot introduction/date |

Maximum: 12 points.

Interpretation:

- 0–4: weak fit
- 5–8: investigate further
- 9–12: strong pilot candidate

## Decision gates

After five interviews:

- If no one scores 9+, do not build monitoring; revisit segmentation.
- If strongest pull is one-off reports, build report export/comparison before monitoring.
- If strongest pull is continuous monitoring, build saved-wallet diff alerts before broad API expansion.
- If evidence provenance is repeatedly irrelevant, narrow the product instead of overinvesting in audit trails.
- If B2B redistribution is desired, resolve CoinGecko commercial licensing before selling report/API access.

## Evidence log template

Use one row per interview in a private operating document; do not publish personal data or private wallet holdings.

| Date | Segment | Role context | Concrete incident? | Score /12 | Strongest artifact | Exact quote | Next step |
|---|---|---|---|---:|---|---|---|
| YYYY-MM-DD | fund/DAO/trader/builder/researcher | anonymized | yes/no | 0–12 | scan/report/alert/API | “...” | pilot/follow-up/none |
