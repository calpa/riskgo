import type { PortfolioAnalysis } from "./types";

export const REPORT_SCHEMA_VERSION = "riskgo.report.v0.2";
export const RISK_MODEL_VERSION = "deterministic-risk-engine-v0.2";

export function buildRiskReport(analysis: PortfolioAnalysis, generatedAt = new Date().toISOString()) {
  return {
    schema: REPORT_SCHEMA_VERSION,
    generatedAt,
    modelVersion: RISK_MODEL_VERSION,
    reproduction: {
      method: "Run the deterministic risk engine over the asset positions, pool composition inputs, execution-impact inputs, stress inputs, and evidence manifest contained in this JSON document.",
      numericAuthority: "deterministic engine outputs; deterministic committee text and Workers AI claims are interpretive and evidence-reviewed",
      steps: [
        "Normalize asset positions and pool/execution evidence from analysis.assets.",
        "Run scoreAsset for each asset and compare with analysis.assetRisks.",
        "Run analyzePortfolio over the same assets, stress input, evidence manifest, truncation flags, and warnings.",
        "Compare summary risk outputs and stress results; upstream payload digests verify the market-data observations but do not include secret material.",
      ],
    },
    analysis,
  };
}
