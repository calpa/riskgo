# RiskGo project notes

## Verification

- `npm run typecheck`
- `npm test`
- `npm run build`
- Local app: `npm run dev -- --host 127.0.0.1`

## Architecture

- React + Vite frontend in `src/`
- Cloudflare Worker API in `worker/`
- Deterministic portfolio risk engine in `src/lib/risk.ts`
- Shared API/domain types in `src/lib/types.ts`
- `/api/demo` returns fixture data and works without external credentials
- `/api/analyze` requires `COINGECKO_API_KEY`; copy `.dev.vars.example` to `.dev.vars` locally
- Primary wallet acquisition uses CoinGecko `/onchain/wallets/{address}/balances?networks=solana`; Solana RPC remains a fallback

## External services

- CoinGecko onchain token batch endpoint: `/onchain/networks/solana/tokens/multi/{addresses}?include=top_pools&include_composition=true`
- Solana RPC calls are intentionally sequential because the official public endpoint rate-limits or blocks batch/heavy calls. The default public fallback is Alchemy's public `demo` Solana endpoint, then the official public endpoint. Public endpoints may return HTTP 403/429 for Workers/serverless egress; configure `SOLANA_RPC_URL` to a private RPC endpoint for reliable live scans.
- Never commit `.dev.vars` or API keys.
