import { describe, expect, it } from "vitest";
import { analyzePortfolio, estimateExitImpact, runStressTest, scoreAsset } from "./risk";
import type { AssetPosition } from "./types";

function asset(overrides: Partial<AssetPosition>): AssetPosition {
  return {
    id: overrides.id ?? overrides.mint ?? "asset",
    mint: overrides.mint ?? "mint",
    symbol: overrides.symbol ?? "TEST",
    name: overrides.name ?? "Test Token",
    decimals: overrides.decimals ?? 6,
    amount: overrides.amount ?? 100,
    priceUsd: overrides.priceUsd ?? 1,
    valueUsd: overrides.valueUsd ?? 100,
    liquidityUsd: overrides.liquidityUsd ?? 10000,
    volume24hUsd: overrides.volume24hUsd ?? 1000,
    assetClass: overrides.assetClass ?? "long-tail",
    verified: overrides.verified ?? true,
    pools: overrides.pools ?? [],
    tokenAccountCount: overrides.tokenAccountCount ?? 1,
    ...overrides,
  };
}

describe("risk engine", () => {
  it("estimates AMM-style exit impact from pool token balance", () => {
    const position = asset({
      amount: 100,
      pools: [{ id: "pool", address: "pool", reserveUsd: 10000, volume24hUsd: 1000, tokenBalance: 400, tokenSide: "base" }],
    });
    expect(estimateExitImpact(position)).toBeCloseTo(0.2);
  });

  it("scores concentrated illiquid assets as risky", () => {
    const position = asset({
      amount: 1000,
      valueUsd: 1000,
      liquidityUsd: 800,
      volume24hUsd: 100,
      pools: [{ id: "pool", address: "pool", reserveUsd: 800, volume24hUsd: 100, tokenBalance: 500, tokenSide: "base" }],
    });
    expect(scoreAsset(position).score).toBeGreaterThanOrEqual(60);
  });


  it("uses executable-route impact as a v0.2 override while retaining pool fallback evidence", () => {
    const base = asset({
      amount: 100,
      valueUsd: 100,
      pools: [{ id: "pool", address: "pool", reserveUsd: 10000, volume24hUsd: 1000, tokenBalance: 400, tokenSide: "base" }],
    });
    const poolOnly = scoreAsset(base);
    const routed = scoreAsset({ ...base, executionImpactPct: 1, executionTradable: true, executionRouteLabels: ["Test AMM"] });

    expect(poolOnly.poolExitImpactPct).toBeCloseTo(20);
    expect(routed.poolExitImpactPct).toBeCloseTo(20);
    expect(routed.exitImpactPct).toBe(1);
    expect(routed.exitImpactSource).toBe("jupiter");
    expect(routed.score).toBeLessThan(poolOnly.score);
  });


  it("keeps a scenario liquidity floor even when current executable impact is zero", () => {
    const liquid = asset({ id: "liquid", assetClass: "major", valueUsd: 1000, executionImpactPct: 0, executionTradable: true });
    const risk = scoreAsset(liquid);
    const result = runStressTest([liquid], [risk], { marketDropPct: 0, liquidityShockPct: 50, stablecoinDepegPct: 0 });
    expect(result.assets[0].lossPct).toBeGreaterThan(0);
  });

  it("stress test applies stablecoin depeg separately from market beta", () => {
    const stable = asset({ id: "stable", assetClass: "stablecoin", symbol: "USDC", valueUsd: 1000 });
    const volatile = asset({ id: "volatile", assetClass: "long-tail", symbol: "TAIL", valueUsd: 1000 });
    const risks = [scoreAsset(stable), scoreAsset(volatile)];
    const result = runStressTest([stable, volatile], risks, { marketDropPct: 30, liquidityShockPct: 50, stablecoinDepegPct: 3 });
    const stableResult = result.assets.find((item) => item.assetId === "stable");
    const volatileResult = result.assets.find((item) => item.assetId === "volatile");
    expect(stableResult!.lossPct).toBeLessThan(volatileResult!.lossPct);
    expect(result.lossUsd).toBeGreaterThan(0);
  });

  it("portfolio analysis produces evidence-linked findings", () => {
    const position = asset({ mint: "abc", amount: 1000, valueUsd: 1000, liquidityUsd: 900, volume24hUsd: 100 });
    const analysis = analyzePortfolio({
      wallet: "wallet",
      assets: [position],
      solBalance: 0,
      tokenAccounts: 1,
      truncated: false,
      evidence: [{ id: "ev1", source: "coingecko", subject: "abc", endpoint: "tokens/multi", observedAt: new Date().toISOString(), note: "test" }],
    });
    expect(analysis.summary.riskScore).toBeGreaterThan(0);
    expect(analysis.findings.length).toBeGreaterThan(0);
    expect(analysis.evidence[0].id).toBe("ev1");
  });
});
