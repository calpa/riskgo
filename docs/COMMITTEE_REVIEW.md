# Risk committee review architecture

## What is implemented now

RiskGo v0.2 uses a deterministic multi-lens committee rather than an opaque single score:

1. **Liquidity auditor** reviews executable-route and pool evidence.
2. **Concentration auditor** reviews top-position share and HHI.
3. **Market-data verifier** reviews missing price, token, and pool coverage.
4. **Stress tester** reviews scenario loss.
5. **Committee cross-check** performs a second pass over draft findings.

The cross-check currently:

- downgrades severe findings if direct evidence linkage is missing
- adds a no-route liquidity finding when valued assets lack Jupiter routes but the first-pass liquidity rule did not fire
- caps committee output so a wallet with many problems does not create an unreadable wall of repetitive findings
- explicitly states that numeric outputs remain deterministic

This is not an LLM pretending to calculate risk. That is intentional for the hackathon: numerical authority stays in reproducible TypeScript.

## Why this design

A financial risk product should not ask an LLM to invent scores. A better separation is:

- deterministic code calculates
- evidence systems prove inputs
- agents explain, critique, and surface anomalies
- humans can inspect the evidence chain

## Post-hackathon Herdr integration path

The remaining upgrade is to use Herdr-style distributed agents for interpretation quality, not numerical authority:

1. Generate a draft deterministic evidence bundle.
2. Send the same bundle to independent reviewer agents with different prompts/lenses.
3. Require every claim to cite evidence IDs.
4. Run a critic agent that attempts to falsify the draft conclusions.
5. Reconcile disagreements using deterministic precedence rules.
6. Publish only claims that survive evidence validation.

Possible reviewer lenses:

- liquidity microstructure reviewer
- scam/spam pattern reviewer
- portfolio concentration reviewer
- data-quality auditor
- adversarial skeptic

## Acceptance criteria for true LLM/agent integration

- No agent can modify numeric outputs directly.
- Every textual claim cites at least one evidence ID.
- Agent responses are stored with model/version/prompt digests.
- Critic disagreement is visible rather than hidden.
- System works with agents disabled; LLM failure never blocks deterministic analysis.
- Cost and latency are bounded per scan.

Until those criteria are met, the UI should say **Risk committee**, not imply a fully deployed AI committee.
