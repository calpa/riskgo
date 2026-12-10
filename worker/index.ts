import { analyzePortfolio } from "../src/lib/risk";
import type { AssetClass, AssetPosition, EvidenceRecord, PoolEvidence, StressInput } from "../src/lib/types";
import { demoAnalysis } from "./demo";
import { agentReviewEvidence, runAgentReview } from "./agent-review";

interface Env {
  COINGECKO_API_KEY?: string;
  COINGECKO_BASE_URL?: string;
  SOLANA_RPC_URL?: string;
  JUPITER_QUOTE_ENABLED?: string;
  AGENT_REVIEW_ENABLED?: string;
  AI?: Ai;
}

const TOKEN_PROGRAM = "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA";
const TOKEN_2022_PROGRAM = "TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb";
const WSOL_MINT = "So11111111111111111111111111111111111111112";
const USDC_MINT = "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v";
const USDT_MINT = "Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB";
const MAX_TOKENS = 100;
const DEFAULT_RPC_URLS = ["https://solana-mainnet.g.alchemy.com/v2/demo", "https://api.mainnet.solana.com"];
const BASE58_PATTERN = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;
const JUPITER_QUOTE_URL = "https://lite-api.jup.ag/swap/v1/quote";
const KNOWN_NON_RETAIL_ADDRESSES: Record<string, string> = {
  "11111111111111111111111111111111": "Solana system program address",
  So11111111111111111111111111111111111111112: "wrapped SOL mint address",
};

type RpcResponse = {
  id: string;
  result?: any;
  error?: { message?: string };
};

function json(data: unknown, init?: ResponseInit): Response {
  const headers = new Headers(init?.headers);
  headers.set("content-type", "application/json; charset=utf-8");
  headers.set("cache-control", "no-store");
  return new Response(JSON.stringify(data), { ...init, headers });
}

function error(status: number, message: string, detail?: string): Response {
  return json({ error: message, detail }, { status });
}

type CachedPayload = { payload: any; expiresAt: number; staleUntil: number };
const upstreamCache = new Map<string, CachedPayload>();
const MAX_UPSTREAM_CACHE_ENTRIES = 250;

function cacheUpstreamPayload(cacheKey: string, entry: CachedPayload) {
  if (upstreamCache.size >= MAX_UPSTREAM_CACHE_ENTRIES) {
    const oldestKey = upstreamCache.keys().next().value;
    if (oldestKey) upstreamCache.delete(oldestKey);
  }
  upstreamCache.set(cacheKey, entry);
}

async function fetchJsonWithPolicy(options: {
  url: string;
  headers: Record<string, string>;
  timeoutMs: number;
  cacheKey?: string;
  cacheTtlMs?: number;
  staleTtlMs?: number;
  retries?: number;
}): Promise<any> {
  const now = Date.now();
  const cacheKey = options.cacheKey ?? options.url;
  const cached = upstreamCache.get(cacheKey);
  if (cached && cached.expiresAt > now) return cached.payload;

  const retries = options.retries ?? 1;
  let lastError: Error | undefined;
  for (let attempt = 0; attempt <= retries; attempt += 1) {
    try {
      const response = await fetch(options.url, {
        headers: options.headers,
        signal: AbortSignal.timeout(options.timeoutMs),
      });
      if (!response.ok) {
        const body = await response.text().catch(() => "");
        const retryable = response.status === 429 || response.status >= 500;
        lastError = new Error(`HTTP ${response.status}${body ? `: ${body.slice(0, 180)}` : ""}`);
        if (retryable && attempt < retries) {
          await sleep(250 * (attempt + 1));
          continue;
        }
        break;
      }
      const payload = (await response.json()) as any;
      if (options.cacheTtlMs) {
        cacheUpstreamPayload(cacheKey, {
          payload,
          expiresAt: now + options.cacheTtlMs,
          staleUntil: now + (options.staleTtlMs ?? options.cacheTtlMs * 4),
        });
      }
      return payload;
    } catch (cause) {
      lastError = cause instanceof Error ? cause : new Error(String(cause));
      if (attempt < retries) await sleep(250 * (attempt + 1));
    }
  }

  if (cached && cached.staleUntil > now) return cached.payload;
  throw lastError ?? new Error("Upstream JSON request failed");
}

export function clearUpstreamCacheForTests() {
  upstreamCache.clear();
}

function parseNumber(value: unknown): number | undefined {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value !== "") {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return undefined;
}

async function sha256(text: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function solanaRpcBatch(rpcUrl: string, wallet: string): Promise<RpcResponse[]> {
  const requests = [
    { jsonrpc: "2.0", id: "balance", method: "getBalance", params: [wallet, { commitment: "finalized" }] },
    {
      jsonrpc: "2.0",
      id: "spl",
      method: "getTokenAccountsByOwner",
      params: [wallet, { programId: TOKEN_PROGRAM }, { commitment: "finalized", encoding: "jsonParsed" }],
    },
    {
      jsonrpc: "2.0",
      id: "token2022",
      method: "getTokenAccountsByOwner",
      params: [wallet, { programId: TOKEN_2022_PROGRAM }, { commitment: "finalized", encoding: "jsonParsed" }],
    },
  ];

  const responses: RpcResponse[] = [];
  for (const request of requests) {
    let lastError: Error | undefined;
    for (let attempt = 0; attempt < 3; attempt += 1) {
      try {
        const response = await fetch(rpcUrl, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(request),
          signal: AbortSignal.timeout(12_000),
        });
        if (response.status === 429 || response.status >= 500) {
          lastError = new Error(`Solana RPC returned HTTP ${response.status}`);
          await sleep(250 * (attempt + 1));
          continue;
        }
        if (!response.ok) {
          const guidance = response.status === 403 || response.status === 429 ? " Public RPC endpoints often block or rate-limit serverless traffic; configure SOLANA_RPC_URL with a private Solana RPC provider endpoint." : "";
          throw new Error(`Solana RPC returned HTTP ${response.status}.${guidance}`);
        }
        responses.push((await response.json()) as RpcResponse);
        lastError = undefined;
        break;
      } catch (cause) {
        lastError = cause instanceof Error ? cause : new Error("Solana RPC request failed");
        await sleep(250 * (attempt + 1));
      }
    }
    if (lastError) throw lastError;
    await sleep(120);
  }
  return responses;
}

function parsedTokenAccountList(result: any): any[] {
  return Array.isArray(result?.value) ? result.value : [];
}

export function readTokenHoldings(rpcResponses: RpcResponse[]): {
  holdings: Map<string, { amount: number; accounts: number; decimals: number }>;
  tokenAccounts: number;
  rpcErrors: string[];
} {
  const holdings = new Map<string, { amount: number; accounts: number; decimals: number }>();
  const rpcErrors: string[] = [];
  let tokenAccounts = 0;

  for (const response of rpcResponses) {
    if (response.id === "balance") continue;
    if (response.error) {
      rpcErrors.push(`${response.id}: ${response.error.message ?? "unknown RPC error"}`);
      continue;
    }
    for (const item of parsedTokenAccountList(response.result)) {
      tokenAccounts += 1;
      const info = item?.account?.data?.parsed?.info;
      const mint = typeof info?.mint === "string" ? info.mint : undefined;
      const amount = parseNumber(info?.tokenAmount?.uiAmount) ?? 0;
      const decimals = parseNumber(info?.tokenAmount?.decimals) ?? 0;
      if (!mint || amount <= 0) continue;
      const existing = holdings.get(mint) ?? { amount: 0, accounts: 0, decimals };
      existing.amount += amount;
      existing.accounts += 1;
      existing.decimals = decimals;
      holdings.set(mint, existing);
    }
  }

  return { holdings, tokenAccounts, rpcErrors };
}

function classify(mint: string, symbol: string, name: string, marketCapUsd?: number, verified = true): AssetClass {
  const upperSymbol = symbol.toUpperCase();
  const lowerName = name.toLowerCase();
  if (mint === WSOL_MINT || upperSymbol === "SOL") return "sol";
  if (mint === USDC_MINT || mint === USDT_MINT || /^USD[CT]?$/.test(upperSymbol) || lowerName.includes("usd coin")) return "stablecoin";
  if (!verified) return "unknown";
  if ((marketCapUsd ?? 0) >= 1_000_000_000 || ["JUP", "PYTH", "JTO", "RAY", "ORCA"].includes(upperSymbol)) return "major";
  return "long-tail";
}

export function normalizePools(tokenItem: any, included: any[]): PoolEvidence[] {
  const includedById = new Map(included.map((item) => [item?.id, item]));
  const refs = Array.isArray(tokenItem?.relationships?.top_pools?.data) ? tokenItem.relationships.top_pools.data : [];
  const tokenAddress = tokenItem?.attributes?.address;

  return refs
    .map((ref: any) => includedById.get(ref?.id))
    .filter(Boolean)
    .map((pool: any): PoolEvidence => {
      const attributes = pool?.attributes ?? {};
      const baseTokenId = pool?.relationships?.base_token?.data?.id ?? "";
      const quoteTokenId = pool?.relationships?.quote_token?.data?.id ?? "";
      const tokenSide = tokenAddress && baseTokenId.endsWith(tokenAddress) ? "base" : tokenAddress && quoteTokenId.endsWith(tokenAddress) ? "quote" : "unknown";
      const tokenBalance = tokenSide === "base" ? parseNumber(attributes.base_token_balance) : tokenSide === "quote" ? parseNumber(attributes.quote_token_balance) : undefined;
      return {
        id: String(pool?.id ?? attributes.address ?? crypto.randomUUID()),
        address: String(attributes.address ?? pool?.id ?? "unknown"),
        name: typeof attributes.name === "string" ? attributes.name : undefined,
        reserveUsd: parseNumber(attributes.reserve_in_usd) ?? 0,
        volume24hUsd: parseNumber(attributes.volume_usd?.h24) ?? 0,
        tokenBalance,
        tokenSide,
        priceChange24h: parseNumber(attributes.price_change_percentage?.h24),
      };
    });
}

async function fetchCoinGeckoTokenBatch(env: Env, mints: string[]): Promise<any> {
  const apiKey = env.COINGECKO_API_KEY;
  if (!apiKey) throw new Error("COINGECKO_API_KEY is not configured");
  const baseUrl = (env.COINGECKO_BASE_URL ?? "https://pro-api.coingecko.com/api/v3").replace(/\/$/, "");
  const endpoint = `${baseUrl}/onchain/networks/solana/tokens/multi/${mints.join(",")}?include=top_pools&include_composition=true`;
  try {
    return await fetchJsonWithPolicy({
      url: endpoint,
      headers: { accept: "application/json", "x-cg-pro-api-key": apiKey },
      timeoutMs: 15_000,
      cacheKey: `cg-token-batch:${mints.join(",")}`,
      cacheTtlMs: 30_000,
      staleTtlMs: 5 * 60_000,
      retries: 1,
    });
  } catch (cause) {
    throw new Error(`CoinGecko returned ${cause instanceof Error ? cause.message : String(cause)}`);
  }
}

async function fetchCoinGeckoTokens(env: Env, mints: string[]): Promise<{ payload: any; endpoint: string; batches: number }> {
  const chunkSize = 50;
  const chunks: string[][] = [];
  for (let index = 0; index < mints.length; index += chunkSize) chunks.push(mints.slice(index, index + chunkSize));

  const data: any[] = [];
  const included: any[] = [];
  const rawBatches: any[] = [];
  for (const chunk of chunks) {
    const payload = await fetchCoinGeckoTokenBatch(env, chunk);
    rawBatches.push(payload);
    if (Array.isArray(payload?.data)) data.push(...payload.data);
    if (Array.isArray(payload?.included)) included.push(...payload.included);
    if (chunks.length > 1) await sleep(150);
  }

  return {
    payload: { data, included, riskgo_batch_count: rawBatches.length, riskgo_batches: rawBatches },
    endpoint: "/onchain/networks/solana/tokens/multi/{addresses}?include=top_pools&include_composition=true",
    batches: rawBatches.length,
  };
}

async function fetchCoinGeckoWalletBalances(env: Env, wallet: string): Promise<{ payload: any; endpoint: string; pagesFetched: number; totalHoldings?: number; inputTruncated: boolean }> {
  const apiKey = env.COINGECKO_API_KEY;
  if (!apiKey) throw new Error("COINGECKO_API_KEY is not configured");
  const baseUrl = (env.COINGECKO_BASE_URL ?? "https://pro-api.coingecko.com/api/v3").replace(/\/$/, "");
  const perPage = 100;
  const maxPages = 5;
  const balances: any[] = [];
  const rawPages: any[] = [];
  let firstPayload: any;
  let totalHoldings: number | undefined;

  for (let page = 1; page <= maxPages; page += 1) {
    const endpoint = `${baseUrl}/onchain/wallets/${wallet}/balances?networks=solana&per_page=${perPage}&page=${page}&sort=value_usd_desc`;
    let payload: any;
    try {
      payload = await fetchJsonWithPolicy({
        url: endpoint,
        headers: { accept: "application/json", "x-cg-pro-api-key": apiKey },
        timeoutMs: 15_000,
        cacheKey: `cg-wallet:${wallet}:${page}`,
        cacheTtlMs: 20_000,
        staleTtlMs: 5 * 60_000,
        retries: 1,
      });
    } catch (cause) {
      throw new Error(`CoinGecko wallet balances returned ${cause instanceof Error ? cause.message : String(cause)}`);
    }
    firstPayload ??= payload;
    rawPages.push(payload);
    const attributes = payload?.data?.attributes ?? {};
    totalHoldings = parseNumber(attributes.total_holdings) ?? totalHoldings;
    const pageBalances = Array.isArray(attributes.balances) ? attributes.balances : [];
    balances.push(...pageBalances);
    if (!pageBalances.length || pageBalances.length < perPage || (totalHoldings !== undefined && balances.length >= totalHoldings)) break;
    await sleep(150);
  }

  const combined = JSON.parse(JSON.stringify(firstPayload ?? { data: { attributes: {} } }));
  combined.data ??= { attributes: {} };
  combined.data.attributes ??= {};
  combined.data.attributes.balances = balances;
  combined.riskgo_pages_fetched = rawPages.length;
  combined.riskgo_input_truncated = totalHoldings !== undefined && balances.length < totalHoldings;

  return {
    payload: combined,
    endpoint: `/onchain/wallets/{address}/balances?networks=solana&per_page=${perPage}`,
    pagesFetched: rawPages.length,
    totalHoldings,
    inputTruncated: combined.riskgo_input_truncated,
  };
}

type WalletMetadata = {
  symbol?: string;
  name?: string;
  priceUsd?: number;
  valueUsd?: number;
  liquidityUsd?: number;
  priceChange24h?: number;
  coingeckoCoinId?: string;
  tokenType?: string;
};

type Holding = { amount: number; accounts: number; decimals: number; wallet?: WalletMetadata };

export function readCoinGeckoWalletHoldings(payload: any): {
  holdings: Map<string, Holding>;
  tokenAccounts: number;
  solBalance: number;
  totalHoldings: number;
  totalValueUsd?: number;
} {
  const attributes = payload?.data?.attributes ?? {};
  const balances = Array.isArray(attributes.balances) ? attributes.balances : [];
  const holdings = new Map<string, Holding>();
  let solBalance = 0;

  for (const item of balances) {
    const amount = parseNumber(item?.balance) ?? 0;
    if (amount <= 0) continue;
    const tokenType = typeof item?.token_type === "string" ? item.token_type : undefined;
    const isNativeSol = tokenType === "native" && item?.network === "solana";
    const address = typeof item?.address === "string" ? item.address : undefined;
    const mint = isNativeSol ? WSOL_MINT : address;
    if (!mint) continue;
    if (isNativeSol) solBalance += amount;
    const existing = holdings.get(mint) ?? { amount: 0, accounts: 0, decimals: parseNumber(item?.decimals) ?? 0 };
    existing.amount += amount;
    existing.accounts += 1;
    existing.decimals = parseNumber(item?.decimals) ?? existing.decimals;
    existing.wallet = {
      symbol: typeof item?.symbol === "string" ? item.symbol : undefined,
      name: typeof item?.name === "string" ? item.name : undefined,
      priceUsd: parseNumber(item?.price_usd),
      valueUsd: parseNumber(item?.value_usd),
      liquidityUsd: parseNumber(item?.total_reserve_in_usd),
      priceChange24h: parseNumber(item?.h24_price_change_percentage),
      coingeckoCoinId: typeof item?.coingecko_coin_id === "string" ? item.coingecko_coin_id : undefined,
      tokenType,
    };
    holdings.set(mint, existing);
  }

  return { holdings, tokenAccounts: balances.length, solBalance, totalHoldings: parseNumber(attributes.total_holdings) ?? balances.length, totalValueUsd: parseNumber(attributes.total_value_usd) };
}

function sanitizeStress(value: unknown): StressInput | undefined {
  if (!value || typeof value !== "object") return undefined;
  const input = value as Record<string, unknown>;
  const numberInRange = (key: string, fallback: number, max: number) => {
    const parsed = parseNumber(input[key]);
    return parsed === undefined ? fallback : Math.min(max, Math.max(0, parsed));
  };
  return {
    marketDropPct: numberInRange("marketDropPct", 30, 95),
    liquidityShockPct: numberInRange("liquidityShockPct", 50, 100),
    stablecoinDepegPct: numberInRange("stablecoinDepegPct", 3, 100),
  };
}

function decimalToRawAmount(amount: number, decimals: number): string | undefined {
  if (!Number.isFinite(amount) || amount <= 0 || decimals < 0 || decimals > 30) return undefined;
  let text = amount.toString().toLowerCase();
  if (text.includes("e")) {
    const [coefficient, exponentText] = text.split("e");
    const exponent = Number(exponentText);
    const [integer, fraction = ""] = coefficient.split(".");
    const digits = `${integer}${fraction}`.replace(/^0+/, "") || "0";
    const decimalIndex = integer.length + exponent;
    if (decimalIndex <= 0) text = `0.${"0".repeat(-decimalIndex)}${digits}`;
    else if (decimalIndex >= digits.length) text = `${digits}${"0".repeat(decimalIndex - digits.length)}`;
    else text = `${digits.slice(0, decimalIndex)}.${digits.slice(decimalIndex)}`;
  }
  const [integer, fraction = ""] = text.split(".");
  if (fraction.length > decimals) return undefined;
  const raw = `${integer}${fraction.padEnd(decimals, "0")}`.replace(/^0+/, "") || "0";
  return raw !== "0" ? raw : undefined;
}

type JupiterExecution = {
  executionImpactPct?: number;
  executionTradable?: boolean;
  executionRouteLabels?: string[];
  status: string;
};

async function fetchJupiterQuote(asset: AssetPosition): Promise<JupiterExecution> {
  const amount = decimalToRawAmount(asset.amount, asset.decimals);
  if (!amount) return { status: "unsafe raw amount" };
  const params = new URLSearchParams({ inputMint: asset.mint, outputMint: USDC_MINT, amount, slippageBps: "50" });
  const endpoint = `${JUPITER_QUOTE_URL}?${params}`;
  try {
    const cached = upstreamCache.get(endpoint);
    if (cached && cached.expiresAt > Date.now()) {
      const impact = parseNumber(cached.payload?.priceImpactPct);
      return {
        executionImpactPct: impact,
        executionTradable: true,
        executionRouteLabels: Array.isArray(cached.payload?.routePlan) ? cached.payload.routePlan.map((route: any) => route?.swapInfo?.label).filter(Boolean).slice(0, 4) : [],
        status: "quoted-cache",
      };
    }
    const response = await fetch(endpoint, { headers: { accept: "application/json" }, signal: AbortSignal.timeout(7_000) });
    if (!response.ok) {
      const body = await response.text().catch(() => "");
      return { executionTradable: response.status === 400 ? false : undefined, status: `HTTP ${response.status}${body.includes("TOKEN_NOT_TRADABLE") ? " token-not-tradable" : ""}` };
    }
    const payload = (await response.json()) as any;
    upstreamCache.set(endpoint, { payload, expiresAt: Date.now() + 20_000, staleUntil: Date.now() + 5 * 60_000 });
    const impact = parseNumber(payload?.priceImpactPct);
    return {
      executionImpactPct: impact,
      executionTradable: true,
      executionRouteLabels: Array.isArray(payload?.routePlan) ? payload.routePlan.map((route: any) => route?.swapInfo?.label).filter(Boolean).slice(0, 4) : [],
      status: "quoted",
    };
  } catch (cause) {
    return { status: cause instanceof Error ? cause.message.slice(0, 100) : "quote failure" };
  }
}

async function enrichWithJupiterExecution(env: Env, assets: AssetPosition[], observedAt: string): Promise<{ assets: AssetPosition[]; evidence?: EvidenceRecord }> {
  if ((env.JUPITER_QUOTE_ENABLED ?? "true").toLowerCase() === "false") return { assets };
  const candidates = assets
    .filter((asset) => asset.verified && asset.priceUsd !== undefined && (asset.valueUsd ?? 0) >= 0.01)
    .filter((asset) => asset.mint !== USDC_MINT && asset.mint !== USDT_MINT)
    .sort((a, b) => (b.valueUsd ?? 0) - (a.valueUsd ?? 0))
    .slice(0, 6);
  if (!candidates.length) return { assets };

  const executions = new Map<string, JupiterExecution>();
  await Promise.all(candidates.map(async (asset) => executions.set(asset.id, await fetchJupiterQuote(asset))));
  const enriched = assets.map((asset) => {
    const execution = executions.get(asset.id);
    if (!execution) return asset;
    return {
      ...asset,
      executionImpactPct: execution.executionImpactPct,
      executionTradable: execution.executionTradable,
      executionRouteLabels: execution.executionRouteLabels,
    };
  });
  const summary = [...executions.entries()].map(([mint, execution]) => ({ mint, ...execution }));
  const quoted = summary.filter((execution) => execution.status.startsWith("quoted")).length;
  const untradable = summary.filter((execution) => execution.executionTradable === false).length;
  return {
    assets: enriched,
    evidence: {
      id: "jupiter-execution-quotes",
      source: "jupiter",
      subject: candidates.map((asset) => asset.symbol).join(","),
      endpoint: "/swap/v1/quote exact-in full-position quotes to USDC",
      observedAt,
      digest: await sha256(JSON.stringify(summary)),
      note: `${quoted}/${candidates.length} top positions returned executable Jupiter routes; ${untradable} explicitly had no tradable route`,
    },
  };
}

export async function analyzeWallet(env: Env, wallet: string, stressInput?: StressInput) {
  if (!env.COINGECKO_API_KEY) throw new Error("COINGECKO_API_KEY is not configured. Add your hackathon Analyst API key to .dev.vars locally or as a Worker secret in production.");
  const observedAt = new Date().toISOString();
  const warnings: string[] = [];
  if (KNOWN_NON_RETAIL_ADDRESSES[wallet]) warnings.push(`Input is the ${KNOWN_NON_RETAIL_ADDRESSES[wallet]}; output describes token inventory controlled by or associated with that public key, not a normal user portfolio.`);
  let holdings = new Map<string, Holding>();
  let tokenAccounts = 0;
  let solBalance = 0;
  let reportedTotalValueUsd: number | undefined;
  let acquisitionEvidence: EvidenceRecord;

  try {
    const walletResult = await fetchCoinGeckoWalletBalances(env, wallet);
    const parsed = readCoinGeckoWalletHoldings(walletResult.payload);
    holdings = parsed.holdings;
    tokenAccounts = parsed.totalHoldings;
    solBalance = parsed.solBalance;
    reportedTotalValueUsd = parsed.totalValueUsd;
    if (walletResult.inputTruncated) warnings.push(`Wallet has ${walletResult.totalHoldings ?? "more"} reported holdings; ingestion is currently capped at ${parsed.tokenAccounts} fetched balances.`);
    if ((walletResult.totalHoldings ?? 0) >= 1000) warnings.push("Very high holding count suggests institutional, program, vault, or operational inventory rather than a retail wallet; the score measures observable inventory risk, not economic ownership.");
    acquisitionEvidence = {
      id: "coingecko-wallet-balances",
      source: "coingecko",
      subject: wallet,
      endpoint: walletResult.endpoint,
      observedAt,
      digest: await sha256(JSON.stringify(walletResult.payload)),
      note: `${parsed.tokenAccounts} Solana holdings observed through CoinGecko wallet balances across ${walletResult.pagesFetched} page(s); upstream reports ${parsed.totalHoldings} total holdings`,
    };
  } catch (cause) {
    const walletFailure = cause instanceof Error ? cause.message : "unknown CoinGecko wallet failure";
    warnings.push(`CoinGecko wallet balance endpoint unavailable; falling back to Solana RPC. ${walletFailure}`);
    const rpcUrls = env.SOLANA_RPC_URL ? [env.SOLANA_RPC_URL] : DEFAULT_RPC_URLS;
    let rpcResponses: RpcResponse[] | undefined;
    const rpcFailures: string[] = [];
    for (const rpcUrl of rpcUrls) {
      try {
        rpcResponses = await solanaRpcBatch(rpcUrl, wallet);
        break;
      } catch (rpcCause) {
        rpcFailures.push(rpcCause instanceof Error ? rpcCause.message : "unknown RPC failure");
      }
    }
    if (!rpcResponses) throw new Error(rpcFailures.join(" | ") || "Solana RPC request failed");
    const balanceResponse = rpcResponses.find((response) => response.id === "balance");
    if (balanceResponse?.error) throw new Error(`Solana balance lookup failed: ${balanceResponse.error.message ?? "unknown error"}`);

    solBalance = (parseNumber(balanceResponse?.result?.value) ?? 0) / 1_000_000_000;
    const parsedRpc = readTokenHoldings(rpcResponses);
    holdings = parsedRpc.holdings as Map<string, Holding>;
    tokenAccounts = parsedRpc.tokenAccounts;
    warnings.push(...parsedRpc.rpcErrors);

    if (solBalance > 0) {
      const existing = holdings.get(WSOL_MINT) ?? { amount: 0, accounts: 0, decimals: 9 };
      existing.amount += solBalance;
      existing.decimals = 9;
      holdings.set(WSOL_MINT, existing);
    }

    acquisitionEvidence = {
      id: "solana-token-accounts",
      source: "solana-rpc",
      subject: wallet,
      endpoint: "getTokenAccountsByOwner jsonParsed",
      observedAt,
      digest: await sha256(JSON.stringify(rpcResponses)),
      note: `${tokenAccounts} token accounts observed across SPL Token and Token-2022 programs`,
    };
  }

  const sortedMintEntries = [...holdings.entries()].sort((a, b) => {
    if (a[0] === WSOL_MINT) return -1;
    if (b[0] === WSOL_MINT) return 1;
    const aValue = a[1].wallet?.valueUsd;
    const bValue = b[1].wallet?.valueUsd;
    if (aValue !== undefined || bValue !== undefined) return (bValue ?? -1) - (aValue ?? -1);
    return b[1].amount - a[1].amount;
  });
  const truncated = sortedMintEntries.length > MAX_TOKENS;
  const selected = sortedMintEntries.slice(0, MAX_TOKENS);
  const mints = selected.map(([mint]) => mint);
  if (!mints.length) throw new Error("Wallet has no SOL or non-zero SPL token balances");

  const { payload, endpoint, batches } = await fetchCoinGeckoTokens(env, mints);
  const tokenItems = Array.isArray(payload?.data) ? payload.data : [];
  const included = Array.isArray(payload?.included) ? payload.included : [];
  const tokensByAddress = new Map(tokenItems.map((item: any) => [item?.attributes?.address, item]));

  const baseAssets: AssetPosition[] = selected.map(([mint, holding]) => {
    const item = tokensByAddress.get(mint) as any;
    const attributes = item?.attributes ?? {};
    const pools = item ? normalizePools(item, included) : [];
    const walletMeta = holding.wallet ?? {};
    const symbol = String(attributes.symbol ?? walletMeta.symbol ?? (mint === WSOL_MINT ? "SOL" : `${mint.slice(0, 4)}…${mint.slice(-4)}`));
    const name = String(attributes.name ?? walletMeta.name ?? (mint === WSOL_MINT ? "Solana" : "Unverified token"));
    const priceUsd = parseNumber(attributes.price_usd) ?? walletMeta.priceUsd;
    const liquidityUsd = parseNumber(attributes.total_reserve_in_usd) ?? walletMeta.liquidityUsd;
    const volume24hUsd = parseNumber(attributes.volume_usd?.h24);
    const marketCapUsd = parseNumber(attributes.market_cap_usd);
    const fdvUsd = parseNumber(attributes.fdv_usd);
    const verified = priceUsd !== undefined;
    const valueUsd = priceUsd === undefined ? walletMeta.valueUsd : holding.amount * priceUsd;
    return {
      id: mint,
      mint,
      symbol,
      name,
      decimals: parseNumber(attributes.decimals) ?? holding.decimals,
      amount: holding.amount,
      priceUsd,
      valueUsd,
      imageUrl: typeof attributes.image_url === "string" ? attributes.image_url : undefined,
      marketCapUsd,
      fdvUsd,
      liquidityUsd,
      volume24hUsd,
      priceChange24h: parseNumber(attributes.price_change_percentage?.h24) ?? pools.find((pool) => pool.priceChange24h !== undefined)?.priceChange24h ?? walletMeta.priceChange24h,
      lastTradeTimestamp: parseNumber(attributes.last_trade_timestamp),
      coingeckoCoinId: typeof attributes.coingecko_coin_id === "string" ? attributes.coingecko_coin_id : walletMeta.coingeckoCoinId,
      coverageStatus: mint === WSOL_MINT ? "native" : !item ? (priceUsd === undefined ? "missing" : "wallet-price-only") : pools.length ? "full" : "partial",
      assetClass: classify(mint, symbol, name, marketCapUsd, verified),
      verified,
      pools,
      tokenAccountCount: holding.accounts,
    };
  });

  const executionEnrichment = await enrichWithJupiterExecution(env, baseAssets, observedAt);
  const assets = executionEnrichment.assets;

  const evidence: EvidenceRecord[] = [
    acquisitionEvidence,
    {
      id: "coingecko-token-batch",
      source: "coingecko",
      subject: mints.slice(0, 6).join(","),
      endpoint,
      observedAt,
      digest: await sha256(JSON.stringify(payload)),
      note: `${tokenItems.length}/${mints.length} selected mints matched CoinGecko token records with top-pool metadata across ${batches} bounded batch(es)`,
    },
    ...(executionEnrichment.evidence ? [executionEnrichment.evidence] : []),
    {
      id: "riskgo-engine",
      source: "riskgo",
      subject: "stress",
      endpoint: "deterministic risk engine v0.2",
      observedAt,
      note: "Risk score, exit-impact estimate, concentration and stress outputs are reproducible from the evidence payload",
    },
  ];

  if (truncated) warnings.push(`Wallet contains more than ${MAX_TOKENS} token mints; analysis is limited to the highest-value ${MAX_TOKENS} normalized balances.`);
  const missing = mints.length - tokenItems.length;
  if (missing > 0) warnings.push(`${missing} token mint${missing === 1 ? "" : "s"} did not resolve to detailed CoinGecko token/pool records; wallet-level balance data was used where available.`);

  const analysis = analyzePortfolio({
    wallet,
    assets,
    solBalance,
    tokenAccounts,
    reportedTotalValueUsd,
    truncated,
    evidence,
    warnings,
    stressInput: sanitizeStress(stressInput),
  });

  const agentReview = await runAgentReview(env, analysis);
  analysis.agentReview = agentReview;
  const reviewEvidence = agentReviewEvidence(agentReview, observedAt);
  if (reviewEvidence) analysis.evidence.push(reviewEvidence);
  return analysis;
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname === "/api/health") {
      return json({ ok: true, service: "riskgo", time: new Date().toISOString(), coingeckoConfigured: Boolean(env.COINGECKO_API_KEY) });
    }

    if (url.pathname === "/api/demo") {
      return json(demoAnalysis());
    }

    if (url.pathname === "/api/analyze") {
      if (request.method !== "POST") return error(405, "Method not allowed");
      let body: { address?: unknown; stressInput?: unknown };
      try {
        body = await request.json();
      } catch {
        return error(400, "Request body must be JSON");
      }
      const address = typeof body.address === "string" ? body.address.trim() : "";
      if (!BASE58_PATTERN.test(address)) return error(400, "Invalid Solana wallet address", "Expected a base58 public key of 32–44 characters.");
      try {
        return json(await analyzeWallet(env, address, sanitizeStress(body.stressInput)));
      } catch (cause) {
        const message = cause instanceof Error ? cause.message : "Unknown analysis failure";
        const status = message.includes("COINGECKO_API_KEY") ? 503 : message.startsWith("Wallet has no") ? 422 : 502;
        return error(status, "Wallet analysis failed", message);
      }
    }

    return new Response(null, { status: 404 });
  },
} satisfies ExportedHandler<Env>;
