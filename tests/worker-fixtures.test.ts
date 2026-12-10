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
