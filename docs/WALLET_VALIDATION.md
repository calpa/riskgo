# Solana wallet validation matrix

Generated: 2026-12-10T13:36:09.842Z
API base: `https://riskgo.calpa.workers.dev`

The matrix intentionally mixes retail long-tail exposure, institutional scale, operational accounts, non-user authority accounts, empty wallets, and malformed input. It is designed to surface data-ingestion and interpretation failure modes rather than prove that one score is correct.

| Case | Archetype | Expected | HTTP | Duration | Value | Coverage | Risk | Assets | Failure/observation |
|---|---|---|---:|---:|---:|---:|---|---:|---|
| retail-long-tail-spam | small retail wallet with long-tail assets, LP positions, dust, and spam-like unsupported mints | success; heterogeneous assets; unverified assets visible as a risk cluster | 200 | 1069ms | $32.15 | 98.9% | 48 moderate | 36 | 10 priced / 26 unverified; warnings: 1 |
| exchange-cold-wallet | large institutional/labeled exchange cold wallet | success or explicit bounded truncation; tests pagination, batching, majors, and large-wallet latency | 200 | 5146ms | $1,547,220,141.85 | 99.3% | 49 moderate | 3153 | 100 priced / 0 unverified; warnings: 3 |
| high-volume-fee-account | high-volume public fee/relayer account | success; validates low-diversity operational accounts and evidence behavior | 200 | 6430ms | $3,876,562.25 | 99.8% | 44 moderate | 2177 | 100 priced / 0 unverified; warnings: 3 |
| program-authority | Raydium Authority V4 program/authority account rather than a normal user wallet | success, empty result, or explicit unsupported-wallet failure; tests non-retail account semantics | 200 | 24499ms | $3,066,160,488.23 | 96.0% | 63 high | 702757 | 100 priced / 0 unverified; warnings: 3 |
| probably-empty-wallet | synthetically valid-looking unused address | graceful empty-wallet error, never a fabricated zero-risk portfolio | 422 | 436ms | — | — | — | — | Wallet analysis failed |
| invalid-address | malformed input | HTTP 400 validation error before any upstream API call | 400 | 104ms | — | — | — | — | Invalid Solana wallet address |

## Failure-mode checklist

- Pagination must not silently drop holdings; truncated ingestion must produce a warning.
- Empty wallets must return an explicit error or empty-state response, not a fake zero-risk analysis.
- Institutional scale must remain bounded by batching/timeouts and must not block the worker indefinitely.
- Unsupported mints must remain visible in aggregate because missing market evidence is itself risk evidence.
- Executable-route absence must be phrased as route unavailability, not proof that an asset is impossible to trade anywhere.
- Invalid addresses must be rejected before upstream API calls.

## Raw success payloads

Successful payloads are stored under `validation/results/` for local inspection. These files may be regenerated and should not be treated as stable fixtures because live market data changes.
