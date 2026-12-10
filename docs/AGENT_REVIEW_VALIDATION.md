# Workers AI agent-review validation

Date: 2026-12-11.

## Implementation under test

- Runtime: Cloudflare Workers AI `env.AI` binding
- Reviewer model: `@cf/meta/llama-3.1-8b-instruct-fast`
- Critic model: `@cf/meta/llama-3.1-8b-instruct-fast` with a separate adversarial critic prompt
- Implementation: `worker/agent-review.ts`
- UI: `AgentReviewPanel` in `src/App.tsx`
- Tests: `worker/agent-review.test.ts`

The current hackathon configuration is role-multi-agent but not heterogeneous-model: three reviewer lenses and one adversarial critic are separate model invocations with different instructions and deterministic validation boundaries.

## Fixture validation

Regression tests cover:

1. invented evidence IDs are removed before claims are published
2. too-short claims are rejected
3. compact evidence bundle is bounded under 4,000 serialized characters for the demo fixture
4. three reviewer lenses plus adversarial critic produce dispositioned claims
5. critic verdicts map to accepted/rejected/conflicted deterministically
6. a reviewer timeout triggers at most one retry
7. an invalid response schema triggers at most one retry
8. model failure does not block deterministic analysis
9. missing Workers AI binding returns `disabled` rather than throwing

The full test suite is 23 tests across 5 files at the final validation point.

## Production smoke scans

Command shape:

```bash
curl -X POST https://riskgo.calpa.workers.dev/api/analyze \
  -H 'content-type: application/json' \
  -d '{"address":"4kg8oh3jdNtn7j2wcS7TrUua31AgbLzDVkBZgTAe44aF"}'
```

Observed production results after final deployment:

| Scan | HTTP | Total scan time | Agent status | Review latency | Model tokens | Claims | Warnings |
|---|---:|---:|---|---:|---:|---:|---|
| final scan 1 | 200 | 5.00 s | completed | 3,733 ms | 7,138 | 3 | none |
| final scan 2 | 200 | 5.27 s | completed | 4,044 ms | 6,862 | 3 | none |
| release verification | 200 | 4.54 s | completed | 3,618 ms | 6,743 | 3 | none |

Common scan context:

- risk score: 48 / moderate
- stress loss: about 36.6%
- reviewers: 3 plus adversarial critic
- citation-valid claims: 3 per scan
- dispositions in all final scans: 3 accepted, 0 rejected, 0 conflicted
- evidence IDs included `workers-ai-agent-review`

Representative per-call usage from final scan 2:

| Lens | Tokens | Latency |
|---|---:|---:|
| liquidity-microstructure | 1,561 | 987 ms |
| data-quality | 1,854 | 2,080 ms |
| concentration-and-behavior | 1,706 | 2,395 ms |
| adversarial-critic | 1,741 | 1,649 ms |

## Final production examples

Accepted claims in the final scans:

- `3 priced assets lack executable Jupiter routes`
- `The top asset share is 43.66–43.78%.`
- `26 assets are unpriced.`

These claims are intentionally narrow. They are less rhetorically impressive than broad AI-generated analysis, but they are easier to verify and are directly tied to the evidence registry.

Earlier production iterations also exercised rejection/disagreement paths: for example, the critic rejected claims that mischaracterized unpriced assets as priced or overstated liquidity evidence. Those paths remain visible in the UI when they occur and are covered by fixture tests.

## Bounds and failure behavior

Implemented controls at the final validation point:

- 3 reviewer calls plus 1 critic call maximum per uncached scan
- compact evidence bundle below 4,000 serialized characters for the demo fixture
- maximum 1 normalized claim per reviewer
- maximum 512 reviewer / 520 critic output tokens per model call
- 5 second timeout per model attempt
- at most one retry after timeout, missing text, or invalid response schema
- 5-minute in-memory cache for identical deterministic evidence bundles, bounded to 100 entries per isolate
- citation validation against existing evidence IDs before publication
- `AGENT_REVIEW_ENABLED=false` configuration escape hatch
- deterministic analysis still returns if reviewers or critic fail

Token usage above is total model usage reported by Workers AI, including prompt tokens; it is not only completion tokens.

## Interpretation

The implementation meets the hackathon agent-loop acceptance criteria:

- numeric outputs remain deterministic
- agent claims require valid evidence citations
- critic disposition and disagreement are visible
- malformed model output and timeouts are bounded and retried once
- failures degrade safely
- token usage and latency are measured in production

It does not solve distributed abuse control, heterogeneous-model review, or commercial-grade review quality. Those remain post-hackathon hardening items.
