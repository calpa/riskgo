# Production hardening status

Date: 2026-12-10.

## Implemented

### Observability

`wrangler.jsonc` enables Workers observability and traces:

- observability enabled
- trace capture enabled
- 10% head sampling rate

This is sufficient for hackathon smoke debugging. Production should add structured upstream latency/quota metrics.

### Upstream resilience

RiskGo now uses bounded upstream fetch policy for CoinGecko JSON GET requests:

- 15s upstream timeout
- one retry for retryable upstream failures
- short backoff
- 20–30s in-memory cache for repeated wallet/token requests
- stale cache fallback for up to 5 minutes when a refresh fails

Jupiter executable quotes use:

- 7s timeout
- 20s in-memory success cache
- 5-minute stale retention window for cached payloads
- graceful degradation to CoinGecko pool evidence when quotes fail

Cache is best-effort because Workers isolate lifetime is not guaranteed. It reduces repeated-scan quota usage but is not a distributed cache.

### Input and failure handling

- Solana addresses are validated before upstream calls.
- Stress inputs are bounded both at the route and inside analysis as defense in depth.
- Empty wallets return HTTP 422 rather than a fabricated zero-risk portfolio.
- Malformed wallets return HTTP 400.
- Large wallets are bounded by page/mint caps and explicit warnings.
- Secrets are stored as Worker secrets and are not exposed to frontend code.

### Validation

- recorded CoinGecko fixture regression tests run without network access
- cache behavior is regression-tested
- production smoke checks passed for health, demo, and live wallet analysis
- multi-wallet production matrix covers retail, institutional, operational, program-authority, empty, and malformed cases

## Known production gaps

1. **No distributed cache:** use Workers KV, Cache API, or Durable Objects if scan volume grows.
2. **No per-user throttling:** public deployment can be abused to consume CoinGecko/Jupiter quota.
3. **No asynchronous scan mode:** program/authority-scale wallets can exceed 20 seconds.
4. **No structured quota metrics:** upstream status, latency, cache hit rate, and credit usage should be logged as metrics.
5. **No alert policy:** production should alert on repeated upstream 429/5xx, scan latency, or empty-evidence responses.
6. **Jupiter public endpoint has no SLA:** production should use a supported Jupiter API plan or self-controlled routing infrastructure if this becomes core commercial functionality.
7. **Workers observability retention/access still needs operational review** before relying on it for incident response.

## Recommended post-hackathon order

1. Add per-IP/per-wallet scan throttling.
2. Move large scans to a queued asynchronous workflow.
3. Add Cache API/KV for analyzed report snapshots.
4. Add structured upstream telemetry and dashboards.
5. Add a private Solana RPC endpoint for fallback.
6. Confirm commercial Jupiter/API licensing and rate limits.
