# Risk report schema v0.2

Downloaded reports are JSON documents produced by `buildRiskReport` in `src/lib/report.ts`.

## Top-level fields

- `schema`: currently `riskgo.report.v0.2`
- `generatedAt`: report creation timestamp
- `modelVersion`: currently `deterministic-risk-engine-v0.2`
- `reproduction`: human-readable reproduction method and steps
- `analysis`: complete portfolio analysis payload

## Included evidence

The embedded analysis includes:

- summary metrics and coverage/truncation metadata
- normalized asset inputs, including amount, price, reserve, volume, pool composition, executable-route impact, and verification state
- asset risk outputs and reasons
- committee findings with evidence IDs
- optional Workers AI agent-review results, including reviewer/critic model identifiers, claim dispositions, critic rationale/disagreements, prompt/response digests, bounded raw response text, retry flags, latency, and token usage by lens
- stress inputs and per-asset stress outputs
- evidence records with endpoint, observation timestamp, notes, and SHA-256 payload digests where available
- warnings

## Redaction rules

Reports must not include:

- CoinGecko API keys
- Solana RPC URLs containing credentials
- Cloudflare secret configuration
- user browser/session metadata
- private notes or user identity metadata

Public wallet addresses and public token/pool market data are not treated as secrets.

## Reproduction procedure

1. Parse the report JSON.
2. Use `analysis.assets` as the normalized positions input.
3. Re-run `scoreAsset` or `analyzePortfolio` from the same model version.
4. Compare asset risk outputs, portfolio score, HHI, and stress outputs.
5. Use evidence IDs and payload digests to audit which upstream observations influenced the analysis.

Live upstream responses are time-varying, so exact reproduction of a historical score requires preserving the normalized input payload. That normalized payload is embedded in the report. Raw upstream payload persistence/signing is post-hackathon scope.
