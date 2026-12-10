import { describe, expect, it } from "vitest";
import { analyzePortfolio } from "./risk";
import { buildRiskReport, REPORT_SCHEMA_VERSION, RISK_MODEL_VERSION } from "./report";
import type { AssetPosition } from "./types";

const position: AssetPosition = {
  id: "mint",
  mint: "mint",
  symbol: "TAIL",
  name: "Tail Token",
  decimals: 6,
  amount: 100,
  priceUsd: 2,
  valueUsd: 200,
  liquidityUsd: 1000,
  volume24hUsd: 100,
  assetClass: "long-tail",
  verified: true,
  pools: [],
  tokenAccountCount: 1,
};

function fixtureAnalysis() {
  return analyzePortfolio({
    wallet: "fixture-wallet",
    assets: [position],
    solBalance: 0,
    tokenAccounts: 1,
    truncated: false,
    evidence: [{ id: "fixture-evidence", source: "coingecko", subject: "mint", endpoint: "tokens/multi", observedAt: "2026-12-10T00:00:00.000Z", digest: "abc123", note: "fixture" }],
    stressInput: { marketDropPct: 30, liquidityShockPct: 50, stablecoinDepegPct: 3 },
  });
}

describe("risk report schema", () => {
  it("contains model versioning, reproduction instructions, inputs, outputs, findings, and evidence", () => {
    const report = buildRiskReport(fixtureAnalysis(), "2026-12-10T01:00:00.000Z");
    expect(report.schema).toBe(REPORT_SCHEMA_VERSION);
    expect(report.modelVersion).toBe(RISK_MODEL_VERSION);
    expect(report.generatedAt).toBe("2026-12-10T01:00:00.000Z");
    expect(report.reproduction.steps.length).toBeGreaterThan(2);
    expect(report.analysis.assets).toHaveLength(1);
    expect(report.analysis.assetRisks).toHaveLength(1);
    expect(report.analysis.findings.length).toBeGreaterThan(0);
    expect(report.analysis.evidence[0].digest).toBe("abc123");
  });

  it("does not include secret configuration values", () => {
    const serialized = JSON.stringify(buildRiskReport(fixtureAnalysis()));
    expect(serialized).not.toContain("COINGECKO_API_KEY");
    expect(serialized).not.toContain("SOLANA_RPC_URL");
    expect(serialized).not.toContain("fixture-key");
  });

  it("produces identical numeric outputs for repeated deterministic fixture recalculation", () => {
    const first = fixtureAnalysis();
    const second = fixtureAnalysis();
    expect(second.summary.riskScore).toBe(first.summary.riskScore);
    expect(second.assetRisks).toEqual(first.assetRisks);
    expect(second.stress).toEqual(first.stress);
  });
});
