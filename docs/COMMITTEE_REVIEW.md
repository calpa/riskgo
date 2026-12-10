# Risk committee and agent-review architecture

Date: 2026-12-11.

## What is implemented now

RiskGo uses a deterministic risk core plus a bounded Workers AI review loop:

1. **Deterministic TypeScript engine** calculates prices, portfolio concentration, exit impact, liquidity coverage, verification gaps, and stress loss.
2. **Deterministic committee cross-check** performs a rule-based second pass over draft findings and caps repetitive output.
3. **Workers AI reviewer lenses** independently interpret the same compact evidence bundle:
   - liquidity microstructure
   - concentration and behavior
   - data quality
4. **Adversarial critic** attempts to falsify the reviewer claims.
5. **Deterministic citation validation** accepts only claims that cite valid evidence IDs already present in the scan evidence registry.

The numeric engine remains authoritative. Agents cannot modify scores, prices, impact estimates, or stress outputs.

## Runtime/provider decision

For the hackathon implementation, RiskGo uses Cloudflare Workers AI through the `AI` binding:

- provider: `cloudflare-workers-ai`
- model: `@cf/meta/llama-3.1-8b-instruct-fast` for both reviewer and critic calls in the current hackathon configuration
- deployment binding: `env.AI`
- configuration: `wrangler.jsonc` with `ai.binding = "AI"`

This provider was chosen because it keeps the public demo self-contained in the existing Cloudflare Worker, avoids adding a third-party model secret, and supports bounded latency/cost measurements in production. The current setup uses the same model with different role prompts; it is a real multi-step reviewer/critic loop, but not yet a heterogeneous-model committee. The review boundary is intentionally narrow: `runAgentReview(env, analysis)` receives a deterministic evidence bundle and returns structured claims. A future Herdr runtime can implement the same contract without changing the deterministic engine or UI data model.

## Agent input contract

`worker/agent-review.ts` compacts the full analysis into a bounded evidence bundle containing:

- portfolio summary metrics
- measured coverage/truncation metadata
- up to 4 clipped warnings
- stress inputs/outputs and top loss contributors
- up to 6 highest-value asset summaries
- up to 5 deterministic findings
- evidence manifest with IDs, source, clipped endpoint, digest prefix, and clipped note

The bundle is regression-tested to remain under 4,000 serialized characters for the demo fixture. Claims must use evidence IDs from `instructions.validEvidenceIds`; invented evidence IDs are filtered out before publication.

## Output contract

Reviewer output:

```json
{"claims":[{"claim":"specific interpretive claim","evidenceIds":["evidence-id"],"confidence":"low|medium|high","severity":"info|watch|warning|critical"}]}
```

Critic output:

```json
{"assessments":[{"claimId":"reviewer-claim-id","verdict":"supported|unsupported|uncertain","rationale":"short rationale"}],"disagreements":["important caveat"]}
```

The UI shows claim disposition transparently:

- `accepted`: critic found the claim supported by cited evidence
- `conflicted`: critic was uncertain or did not complete assessment
- `rejected`: critic found the claim unsupported or overstated

Critic disagreements are displayed rather than hidden. Transcripts include model, latency, token usage, prompt digest, response digest, excerpt, and bounded raw response text for auditability.

## Cost and latency bounds

Implemented controls:

- 3 reviewer calls plus 1 critic call maximum per uncached scan
- maximum 1 claim per reviewer
- maximum 512 reviewer / 520 critic output tokens per model call
- 5 second timeout per reviewer/critic attempt
- at most one retry after a timeout, missing text, or invalid response schema
- low temperature (`0.1`) and fixed seed best effort (`42`)
- compact evidence bundle with clipped fields and top-N assets
- 5-minute in-memory cache for identical deterministic evidence bundles, bounded to 100 entries per isolate
- fail-open for deterministic analysis: agent failure never blocks scan output
- `AGENT_REVIEW_ENABLED=false` disables the agent loop while preserving deterministic analysis

Production smoke measurement on 2026-12-11 for wallet `4kg8oh3jdNtn7j2wcS7TrUua31AgbLzDVkBZgTAe44aF`:

- repeated production scans completed all 3 reviewer lenses plus critic
- agent-review latency: 3,618–4,044 ms in the final repeated scans
- total model usage: 6,743–7,138 tokens across 4 calls
- scan HTTP time: 4.54–5.27 seconds
- 3 citation-valid claims per scan
- dispositions in the final scans: 3 accepted, 0 rejected, 0 conflicted
- warnings: none
- evidence record added: `workers-ai-agent-review`

These are application-level bounds, not a complete abuse-control system. A public deployment should still add per-user/per-IP throttling and provider spend limits before operating as a commercial API.

## Production behavior observed

Final repeated production scans produced three accepted, citation-valid claims:

- `3 priced assets lack executable Jupiter routes`
- `The top asset share is 43.66–43.78%.`
- `26 assets are unpriced.`

The critic rationales directly referenced executable-route evidence, top-asset-share evidence, and verification-gap evidence. Earlier validation runs also produced useful rejections when reviewers mischaracterized unpriced assets as priced; those rejection paths remain part of the implementation and fixture tests. The final demo snapshot happens to show all three narrow claims accepted because they were directly supported by the deterministic evidence.

## Fallback behavior

- If the Workers AI binding is missing, status is `disabled` and deterministic findings remain authoritative.
- If all reviewer calls fail or produce no citation-valid claims, status is `failed` and no agent claims are shown.
- If some reviewers or the critic fail, status is `degraded`; unassessed claims remain `conflicted` rather than being promoted to accepted.
- Scan responses still include deterministic risk outputs in all these cases.

## Remaining limitations

1. Review quality is model-dependent and should be evaluated against a growing fixture corpus.
2. Claims are citation-validated, but natural-language interpretation can still be wrong; that is why critic dispositions remain visible.
3. Cache is isolate-local, not distributed.
4. Public endpoint abuse controls are incomplete.
5. The loop is bounded but adds latency; asynchronous scan/report generation would be preferable for large wallets.
6. Herdr-style distributed execution is future infrastructure, not the current hackathon dependency.
