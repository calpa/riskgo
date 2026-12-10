import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { analyzeWallet, clearUpstreamCacheForTests } from "../worker/index";
import walletFixture from "./fixtures/coingecko-wallet-4kg8.json";
import tokenFixture from "./fixtures/coingecko-tokens-4kg8.json";

const WALLET = "4kg8oh3jdNtn7j2wcS7TrUua31AgbLzDVkBZgTAe44aF";

function fixtureResponse(payload: unknown): Response {
  return new Response(JSON.stringify(payload), { status: 200, headers: { "content-type": "application/json" } });
}

describe("recorded CoinGecko fixture regression", () => {
  beforeEach(() => clearUpstreamCacheForTests());
  afterEach(() => vi.unstubAllGlobals());

  it("reconstructs the live sample-wallet analysis without network access", async () => {
    const upstreamCalls: string[] = [];
    vi.stubGlobal("fetch", vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      upstreamCalls.push(url);
      if (url.includes("/onchain/wallets/") && url.includes("per_page=100")) return fixtureResponse(walletFixture);
      if (url.includes("/onchain/networks/solana/tokens/multi/")) return fixtureResponse(tokenFixture);
      throw new Error(`Unexpected upstream call in fixture test: ${url}`);
    }));

    const analysis = await analyzeWallet({ COINGECKO_API_KEY: "fixture-key", JUPITER_QUOTE_ENABLED: "false" }, WALLET);

    expect(upstreamCalls).toHaveLength(2);
    expect(analysis.summary.wallet).toBe(WALLET);
    expect(analysis.summary.tokenAccounts).toBe(36);
    expect(analysis.summary.pricedAssets).toBe(10);
    expect(analysis.summary.unpricedAssets).toBe(26);
    expect(analysis.summary.totalValueUsd).toBeGreaterThan(32);
    expect(analysis.summary.totalValueUsd).toBeLessThan(33);
    expect(analysis.summary.riskScore).toBeGreaterThan(30);
    expect(analysis.summary.riskScore).toBeLessThan(70);
    expect(analysis.assets[0]?.symbol).toBe("RAY");
    expect(analysis.evidence.map((record) => record.id)).toEqual(["coingecko-wallet-balances", "coingecko-token-batch", "riskgo-engine"]);
    expect(analysis.findings.length).toBeGreaterThanOrEqual(3);
  });


  it("paginates large wallets and chunks token enrichment at bounded batch sizes", async () => {
    const alphabet = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
    const mintFor = (index: number) => `${alphabet[index % alphabet.length]}${String(index).padStart(3, "0")}x${"A".repeat(39)}`.slice(0, 44);
    const balanceFor = (index: number) => ({
      network: "solana",
      address: mintFor(index),
      token_type: "spl",
      name: `Fixture ${index}`,
      symbol: `F${index}`,
      decimals: 6,
      balance_raw: "1000000",
      balance: "1",
    });
    const makePage = (start: number, count: number) => ({
      data: {
        id: WALLET,
        type: "wallet",
        attributes: {
          wallet_address: WALLET,
          total_value_usd: "0",
          total_holdings: 101,
          networks: [],
          balances: Array.from({ length: count }, (_, offset) => balanceFor(start + offset)),
        },
      },
    });
    const upstreamCalls: string[] = [];
    vi.stubGlobal("fetch", vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      upstreamCalls.push(url);
      if (url.includes("/onchain/wallets/")) return fixtureResponse(new URL(url).searchParams.get("page") === "1" ? makePage(0, 100) : makePage(100, 1));
      if (url.includes("/tokens/multi/")) return fixtureResponse({ data: [], included: [] });
      throw new Error(`Unexpected upstream call in pagination test: ${url}`);
    }));

    const analysis = await analyzeWallet({ COINGECKO_API_KEY: "fixture-key", JUPITER_QUOTE_ENABLED: "false" }, WALLET);
    const walletCalls = upstreamCalls.filter((url) => url.includes("/onchain/wallets/"));
    const tokenCalls = upstreamCalls.filter((url) => url.includes("/tokens/multi/"));
    expect(walletCalls).toHaveLength(2);
    expect(tokenCalls).toHaveLength(2);
    expect(analysis.summary.tokenAccounts).toBe(101);
    expect(analysis.summary.truncated).toBe(true);
    expect(analysis.evidence[0].note).toContain("2 page(s)");
    expect(analysis.evidence[1].note).toContain("2 bounded batch(es)");
  });

  it("reuses short-lived upstream cache entries across repeated scans", async () => {
    const upstreamCalls: string[] = [];
    vi.stubGlobal("fetch", vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      upstreamCalls.push(url);
      if (url.includes("/onchain/wallets/")) return fixtureResponse(walletFixture);
      if (url.includes("/tokens/multi/")) return fixtureResponse(tokenFixture);
      throw new Error(`Unexpected upstream call in fixture test: ${url}`);
    }));

    await analyzeWallet({ COINGECKO_API_KEY: "fixture-key", JUPITER_QUOTE_ENABLED: "false" }, WALLET);
    await analyzeWallet({ COINGECKO_API_KEY: "fixture-key", JUPITER_QUOTE_ENABLED: "false" }, WALLET);
    expect(upstreamCalls).toHaveLength(2);
  });

  it("sanitizes hostile stress input into bounded numeric ranges", async () => {
    vi.stubGlobal("fetch", vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes("/onchain/wallets/")) return fixtureResponse(walletFixture);
      if (url.includes("/tokens/multi/")) return fixtureResponse(tokenFixture);
      throw new Error(`Unexpected upstream call in fixture test: ${url}`);
    }));

    const hostile = { marketDropPct: 10_000, liquidityShockPct: -50, stablecoinDepegPct: Number.NaN } as never;
    const analysis = await analyzeWallet({ COINGECKO_API_KEY: "fixture-key", JUPITER_QUOTE_ENABLED: "false" }, WALLET, hostile);
    expect(analysis.stress.input.marketDropPct).toBeLessThanOrEqual(95);
    expect(analysis.stress.input.liquidityShockPct).toBeGreaterThanOrEqual(0);
    expect(Number.isFinite(analysis.stress.input.stablecoinDepegPct)).toBe(true);
  });
});
