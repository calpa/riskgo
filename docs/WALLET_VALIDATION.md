# Solana wallet validation matrix

Generated: 2026-12-10T13:50:03.945Z
API base: `https://riskgo.calpa.workers.dev`

The matrix intentionally mixes retail long-tail exposure, institutional scale, operational accounts, non-user authority accounts, empty wallets, and malformed input. It is designed to surface data-ingestion and interpretation failure modes rather than prove that one score is correct.

| Case | Archetype | Expected | HTTP | Duration | Value | Coverage | Risk | Assets | Failure/observation |
|---|---|---|---:|---:|---:|---:|---|---:|---|
| retail-long-tail-spam | small retail wallet with long-tail assets, LP positions, dust, and spam-like unsupported mints | success; heterogeneous assets; unverified assets visible as a risk cluster | 200 | 1212ms | $32.19 | 99.2% | 48 moderate | 36 | 10 priced / 26 unverified; warnings: 1 |
| exchange-cold-wallet | large institutional/labeled exchange cold wallet | success or explicit bounded truncation; tests pagination, batching, majors, and large-wallet latency | 200 | 4747ms | $1,548,045,247.89 | 99.2% | 49 moderate | 3153 | 100 priced / 0 unverified; warnings: 3 |
| high-volume-fee-account | high-volume public fee/relayer account | success; validates low-diversity operational accounts and evidence behavior | 200 | 5055ms | $3,925,600.42 | 100.0% | 45 moderate | 2178 | 100 priced / 0 unverified; warnings: 3 |
| program-authority | Raydium Authority V4 program/authority account rather than a normal user wallet | success, empty result, or explicit unsupported-wallet failure; tests non-retail account semantics | 200 | 20910ms | $3,066,120,234.61 | 96.0% | 63 high | 702757 | 100 priced / 0 unverified; warnings: 3 |
| system-program-address | Solana system program address supplied as if it were a user wallet | success with explicit non-retail/program-inventory warning; must not be interpreted as a user portfolio | 200 | 4402ms | $85,664,566.7 | 99.8% | 82 critical | 4870 | 100 priced / 0 unverified; warnings: 4 |
| wsol-mint-as-wallet | WSOL mint address supplied as if it were an externally owned wallet | success with explicit mint-versus-wallet warning; tests inventory interpretation boundaries | 200 | 4512ms | $123,471.9 | 97.8% | 39 moderate | 455 | 100 priced / 0 unverified; warnings: 2 |
| probably-empty-wallet | synthetically valid-looking unused address | graceful empty-wallet error, never a fabricated zero-risk portfolio | 422 | 625ms | — | — | —  | — | Wallet analysis failed |
| invalid-address | malformed input | HTTP 400 validation error before any upstream API call | 400 | 86ms | — | — | —  | — | Invalid Solana wallet address |

## Failure-mode checklist

- Pagination must not silently drop holdings; truncated ingestion must produce a warning.
- Empty wallets must return an explicit error or empty-state response, not a fake zero-risk analysis.
- Institutional scale must remain bounded by batching/timeouts and must not block the worker indefinitely.
- Unsupported mints must remain visible in aggregate because missing market evidence is itself risk evidence.
- Executable-route absence must be phrased as route unavailability, not proof that an asset is impossible to trade anywhere.
- Invalid addresses must be rejected before upstream API calls.

## Raw success payloads

Successful payloads are stored under `validation/results/` for local inspection. These files may be regenerated and should not be treated as stable fixtures because live market data changes.
