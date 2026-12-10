import { describe, expect, it } from "vitest";
import { analyzePortfolio } from "./risk";
import { buildRiskReport, REPORT_SCHEMA_VERSION, RISK_MODEL_VERSION } from "./report";
import type { AgentReviewResult, AssetPosition } from "./types";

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

  it("embeds agent-review dispositions and digests when present", () => {
    const analysis = fixtureAnalysis();
    const agentReview: AgentReviewResult = {
      status: "completed",
      provider: "cloudflare-workers-ai",
      model: "@cf/meta/llama-3.1-8b-instruct-fast",
      reviewerCount: 3,
      latencyMs: 1200,
      promptDigest: "prompt-digest",
      responseDigest: "response-digest",
      claims: [{
        id: "data-quality-1",
        lens: "data-quality",
        claim: "Fixture coverage is partial but explicit.",
        evidenceIds: ["fixture-evidence"],
        confidence: "medium",
        severity: "watch",
        disposition: "accepted",
      }],
      disagreements: [],
      warnings: [],
      transcripts: [],
    };
    analysis.agentReview = agentReview;
    const report = buildRiskReport(analysis);
    expect(report.analysis.agentReview?.responseDigest).toBe("response-digest");
    expect(report.analysis.agentReview?.claims[0].disposition).toBe("accepted");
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
