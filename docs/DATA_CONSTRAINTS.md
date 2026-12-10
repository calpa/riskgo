# CoinGecko data constraints and licensing validation

Status: validated for the hackathon MVP on 2026-12-10. This is operational research, not legal advice.

## Endpoints used

### Wallet balances

```text
GET /onchain/wallets/{address}/balances?networks=solana&per_page=100&page={n}&sort=value_usd_desc
```

Validated behavior:

- Solana is a supported network id.
- Analyst-plan-or-above access works with the hackathon key.
- `per_page` supports up to 100.
- Response includes `total_value_usd`, `total_holdings`, per-network summaries, and a `balances` array.
- Balance rows include token address, `token_type`, symbol/name, decimals, raw and UI balance, price, USD value, 24h price change, reserve, and CoinGecko coin id when available.
- There is no explicit pagination cursor in the observed response; RiskGo pages until collected rows reach `total_holdings`, a short page occurs, or the bounded maximum page count is reached.
- `total_value_usd` and `total_holdings` are scoped to the query/filter, not necessarily a canonical whole-wallet valuation across every possible network.

Implementation consequence:

- RiskGo currently fetches at most 5 pages / 500 balances.
- Risk artifacts explicitly report when ingestion is truncated.
- Very high holding counts produce an inventory-semantics warning because a program, vault, exchange, or operational account is not economically equivalent to a retail wallet.

References:

- https://docs.coingecko.com/reference/wallet-token-balances.md
- https://coingecko.com/learn/track-crypto-wallet-transactions-balances-pnl

### Token/pool enrichment

```text
GET /onchain/networks/solana/tokens/multi/{addresses}?include=top_pools&include_composition=true
```

Validated behavior:

- Analyst plan supports up to 50 Solana contract addresses per request.
- `include=top_pools` returns related pool records.
- `include_composition=true` surfaces base/quote token balances where available.
- Native SOL must not be sent as a token contract address; RiskGo handles it as native/WSOL internally and excludes it from the contract batch.
- Some wallet mints do not resolve to detailed token records. This is normal long-tail behavior and is treated as a verification-risk signal.

Implementation consequence:

- RiskGo chunks mint batches at 50.
- Pool-derived exit impact is fallback evidence only, not a complete best-execution model.

References:

- https://docs.coingecko.com/reference/tokens-data-contract-addresses
- https://docs.coingecko.com/reference/tokens-data-contract-addresses-multi.md


## Observed Solana coverage matrix

A production validation sample across 486 unique mints/assets produced:

- 54.5% `full`: detailed token record plus pool-composition evidence
- 40.7% `partial`: detailed token record without pool composition
- 4.5% `missing`: no detailed token/pool record and no reliable wallet-level price
- 0.2% native SOL handling

This is not a representative measurement of all Solana tokens because validation wallets are not a random sample. It is still sufficient evidence that long-tail coverage gaps must remain visible in the product rather than hidden.

Full matrix: `docs/COVERAGE_MATRIX.md`.

## Plan and rate limits

The current public CoinGecko pricing/support documentation states for Analyst:

- approximately 500k call credits/month
- 500 requests/minute
- 90+ market-data endpoints
- REST and WebSocket access
- commercial license
- historical data from 2013

Rate limits are applied per API key and per IP address. RiskGo's per-scan upstream usage is variable:

- 1–5 wallet-balance pages
- 1–2 token-enrichment chunks for up to 100 mints
- zero Solana RPC calls in the normal CoinGecko-first path
- up to 6 Jupiter quote calls, outside CoinGecko quota

This is acceptable for demos but not enough for unthrottled public use. Production needs caching, per-IP scan limits, asynchronous large-wallet scans, and quota observability.

References:

- https://coingecko.com/en/api/pricing.md
- https://support.coingecko.com/hc/en-us/articles/23189120457497-What-is-the-rate-limit-for-the-paid-CoinGecko-API

## Licensing constraints

Public CoinGecko pricing/licensing documentation says paid self-serve plans include standard commercial rights:

- RiskGo may charge for a product that incorporates CoinGecko data.
- Public display requires prominent attribution such as “Data provided by CoinGecko” with a link to the CoinGecko API page.
- RiskGo may not sell, rent, lease, sublicense, redistribute, or syndicate access to the CoinGecko API itself.
- Redistribution/resale/white-label use requires custom or Enterprise licensing.

Implementation consequence:

- The hackathon product can display derived risk analysis with attribution.
- A downloadable report containing normalized input data should be treated carefully before commercial redistribution.
- Do not expose the CoinGecko API key through frontend code, public repos, or user-accessible proxy endpoints.
- Post-hackathon commercialization must confirm whether report export constitutes redistribution in the intended business model.

References:

- https://coingecko.com/en/api/pricing.md
- https://support.coingecko.com/hc/en-us/articles/16760512207257-What-are-the-differences-between-commercial-and-custom-licenses

## Remaining validations needed before production

1. Confirm exact call-credit costing for onchain endpoints; request count may not equal credit consumption.
2. Confirm contractual treatment of evidence bundles and downloadable normalized data.
3. Add upstream 429 handling, exponential backoff, and cache-control policy.
4. Test behavior when wallet-balance pages are inconsistent due to live portfolio changes.
5. Test low-value and reserve filters as a way to reduce large-wallet ingestion without hiding tail risk.
6. Confirm whether hackathon access includes webhooks; the registration page said REST and WebSocket but not webhooks.
