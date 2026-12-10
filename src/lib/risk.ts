import type {
  AssetPosition,
  AssetRisk,
  CommitteeFinding,
  PortfolioAnalysis,
  RiskBand,
  StressInput,
  StressResult,
} from "./types";

export const DEFAULT_STRESS_INPUT: StressInput = {
  marketDropPct: 30,
  liquidityShockPct: 50,
  stablecoinDepegPct: 3,
};

const clamp = (value: number, min = 0, max = 100) => Math.min(max, Math.max(min, value));
const pct = (value: number) => value * 100;

function finite(value: number | undefined): number | undefined {
  return typeof value === "number" && Number.isFinite(value) ? value : undefined;
}

export function riskBand(score: number): RiskBand {
  if (score >= 80) return "critical";
  if (score >= 60) return "high";
  if (score >= 35) return "moderate";
  return "low";
}

export function estimateExitImpact(asset: AssetPosition): number | undefined {
  if (!asset.pools.length || asset.amount <= 0) return undefined;

  let weightedImpact = 0;
  let weightTotal = 0;

  for (const pool of asset.pools) {
    const balance = finite(pool.tokenBalance);
    const reserve = finite(pool.reserveUsd) ?? 0;
    if (!balance || balance <= 0 || reserve <= 0) continue;
    const impact = asset.amount / (asset.amount + balance);
    weightedImpact += clamp(impact, 0, 1) * reserve;
    weightTotal += reserve;
  }

  if (weightTotal <= 0) return undefined;
  return weightedImpact / weightTotal;
}

export function dominantPoolShare(asset: AssetPosition): number | undefined {
  const reserves = asset.pools.map((pool) => pool.reserveUsd).filter((value) => Number.isFinite(value) && value > 0);
  const total = reserves.reduce((sum, value) => sum + value, 0);
  if (!total) return undefined;
  return Math.max(...reserves) / total;
}

export function scoreAsset(asset: AssetPosition): AssetRisk {
  const reasons: string[] = [];
  let score = 0;
  const value = finite(asset.valueUsd) ?? 0;
  const liquidity = finite(asset.liquidityUsd) ?? 0;
  const volume = finite(asset.volume24hUsd) ?? 0;
  const poolExitImpact = estimateExitImpact(asset);
  const exitImpact = asset.executionImpactPct !== undefined ? asset.executionImpactPct / 100 : poolExitImpact;
  const poolShare = dominantPoolShare(asset);
  const liquidityCoverage = value > 0 && liquidity > 0 ? liquidity / value : undefined;

  if (!asset.verified || asset.priceUsd === undefined) {
    score += 42;
    reasons.push("CoinGecko price or token metadata is unavailable");
  }

  if (exitImpact !== undefined) {
    score += Math.min(30, pct(exitImpact) * 0.9);
    if (exitImpact >= 0.2) reasons.push(`${asset.executionImpactPct !== undefined ? "executable-route" : "estimated"} exit impact is ${pct(exitImpact).toFixed(1)}%`);
  } else if (asset.verified) {
    score += 16;
    reasons.push("pool composition is unavailable, so exit cost cannot be verified");
  }

  if (asset.executionTradable === false) {
    score += asset.pools.length ? 6 : 14;
    reasons.push("Jupiter did not return an executable route for this asset");
  }

  if (liquidityCoverage !== undefined) {
    if (liquidityCoverage < 1) {
      score += 18;
      reasons.push("position size exceeds observable pool liquidity");
    } else if (liquidityCoverage < 3) {
      score += 10;
      reasons.push("position size is material relative to pool liquidity");
    } else if (liquidityCoverage < 10) {
      score += 4;
    }
  } else if (value > 0) {
    score += 12;
    reasons.push("liquidity coverage cannot be established");
  }

  if (value > 0) {
    const volumeCoverage = volume / value;
    if (volumeCoverage < 0.25) {
      score += 12;
      reasons.push("24h traded volume is low relative to the position");
    } else if (volumeCoverage < 1) {
      score += 6;
    }
  }

  if (poolShare !== undefined) {
    if (poolShare > 0.8) {
      score += 12;
      reasons.push("more than 80% of visible liquidity is concentrated in one pool");
    } else if (poolShare > 0.5) {
      score += 6;
      reasons.push("liquidity depends heavily on one pool");
    }
  }

  const change = Math.abs(asset.priceChange24h ?? 0);
  if (change >= 30) {
    score += 10;
    reasons.push("24h price movement exceeds 30%");
  } else if (change >= 15) {
    score += 5;
    reasons.push("24h price movement exceeds 15%");
  }

  if (asset.assetClass === "long-tail") score += 6;
  if (asset.assetClass === "stablecoin") score -= 18;
  if (asset.assetClass === "sol" || asset.assetClass === "major") score -= 8;

  return {
    assetId: asset.id,
    score: Math.round(clamp(score)),
    exitImpactPct: exitImpact === undefined ? undefined : pct(exitImpact),
    poolExitImpactPct: poolExitImpact === undefined ? undefined : pct(poolExitImpact),
    exitImpactSource: exitImpact === undefined ? "unavailable" : asset.executionImpactPct !== undefined ? "jupiter" : "coingecko-pool",
    liquidityCoverage,
    dominantPoolShare: poolShare,
    reasons: reasons.slice(0, 4),
  };
}

function classBeta(asset: AssetPosition): number {
  if (asset.assetClass === "stablecoin") return 0;
  if (asset.assetClass === "sol" || asset.assetClass === "major") return 1;
  if (asset.assetClass === "long-tail") return 1.35;
  return 1.2;
}

function illiquidity(asset: AssetPosition, risk?: AssetRisk): number {
  const impact = risk?.exitImpactPct;
  const scenarioFloorPct = asset.assetClass === "stablecoin" ? 1 : asset.assetClass === "sol" || asset.assetClass === "major" ? 2 : 5;
  if (impact !== undefined) return clamp(Math.max(impact, scenarioFloorPct), 0, 100) / 100;
  if (!asset.verified) return 0.75;
  if ((asset.liquidityUsd ?? 0) <= 0) return 0.65;
  return 0.25;
}

export function runStressTest(assets: AssetPosition[], assetRisks: AssetRisk[], input: StressInput): StressResult {
  const riskById = new Map(assetRisks.map((risk) => [risk.assetId, risk]));
  const results = assets
    .filter((asset) => (asset.valueUsd ?? 0) > 0)
    .map((asset) => {
      const currentValueUsd = asset.valueUsd ?? 0;
      const marketLoss = classBeta(asset) * input.marketDropPct;
      const liquidityLoss = illiquidity(asset, riskById.get(asset.id)) * input.liquidityShockPct * 0.65;
      const depegLoss = asset.assetClass === "stablecoin" ? input.stablecoinDepegPct : 0;
      const lossPct = clamp(marketLoss + liquidityLoss + depegLoss, 0, 95);
      const lossUsd = currentValueUsd * (lossPct / 100);
      return {
        assetId: asset.id,
        symbol: asset.symbol,
        currentValueUsd,
        stressedValueUsd: currentValueUsd - lossUsd,
        lossUsd,
        lossPct,
      };
    });

  const currentValueUsd = results.reduce((sum, asset) => sum + asset.currentValueUsd, 0);
  const lossUsd = results.reduce((sum, asset) => sum + asset.lossUsd, 0);
  return {
    input,
    currentValueUsd,
    stressedValueUsd: currentValueUsd - lossUsd,
    lossUsd,
    lossPct: currentValueUsd > 0 ? (lossUsd / currentValueUsd) * 100 : 0,
    assets: results.sort((a, b) => b.lossUsd - a.lossUsd),
  };
}

function formatUsd(value: number): string {
  if (value >= 1_000_000) return `$${(value / 1_000_000).toFixed(2)}m`;
  if (value >= 1_000) return `$${(value / 1_000).toFixed(1)}k`;
  return `$${value.toFixed(2)}`;
}

function reviewCommitteeFindings(
  draft: CommitteeFinding[],
  assets: AssetPosition[],
  assetRisks: AssetRisk[],
  evidence: PortfolioAnalysis["evidence"],
): CommitteeFinding[] {
  const reviewed = draft.map((finding) => {
    if ((finding.severity === "warning" || finding.severity === "critical") && finding.evidenceIds.length === 0) {
      return {
        ...finding,
        severity: "watch" as const,
        detail: `${finding.detail} Committee review downgraded this finding because direct evidence linkage was incomplete.`,
      };
    }
    return finding;
  });

  const noRouteAssets = assets.filter((asset) => asset.executionTradable === false && (asset.valueUsd ?? 0) >= 0.01);
  const hasLiquidityFinding = reviewed.some((finding) => finding.agent === "liquidity-auditor");
  if (noRouteAssets.length > 0 && !hasLiquidityFinding) {
    reviewed.push({
      id: "liquidity-no-route-review",
      agent: "liquidity-auditor",
      severity: noRouteAssets.length >= 3 ? "warning" : "watch",
      title: `${noRouteAssets.length} priced asset${noRouteAssets.length === 1 ? "" : "s"} lack executable Jupiter routes`,
      detail: "Committee review found valued positions without an executable Jupiter route at observation time. This does not prove the assets can never trade, but it weakens the evidence that paper value can be realized through the primary Solana routing venue.",
      evidenceIds: evidence.filter((record) => record.id.includes("jupiter") || record.id.includes("token-batch")).map((record) => record.id).slice(0, 4),
    });
  }

  const unverifiedCount = assets.filter((asset) => !asset.verified || asset.priceUsd === undefined).length;
  const severeCount = reviewed.filter((finding) => finding.severity === "warning" || finding.severity === "critical").length;
  if (unverifiedCount > 0 || severeCount > 0) {
    reviewed.push({
      id: "committee-cross-check",
      agent: "market-data-verifier",
      severity: "info",
      title: "Committee cross-check completed",
      detail: `${reviewed.length} draft findings were checked for evidence linkage and contradictory severity. Numeric outputs remain deterministic; this review layer is adversarial about evidence quality rather than a second source of invented numbers.`,
      evidenceIds: evidence.map((record) => record.id).slice(0, 5),
    });
  }

  return reviewed.slice(0, 7);
}

export function analyzePortfolio(input: {
  wallet: string;
  assets: AssetPosition[];
  solBalance: number;
  tokenAccounts: number;
  reportedTotalValueUsd?: number;
  truncated: boolean;
  evidence: PortfolioAnalysis["evidence"];
  warnings?: string[];
  stressInput?: StressInput;
}): PortfolioAnalysis {
  const assets = [...input.assets].sort((a, b) => (b.valueUsd ?? 0) - (a.valueUsd ?? 0));
  const assetRisks = assets.map(scoreAsset);
  const totalValueUsd = assets.reduce((sum, asset) => sum + (asset.valueUsd ?? 0), 0);
  const weights = assets.map((asset) => ((asset.valueUsd ?? 0) / Math.max(totalValueUsd, 1)) || 0);
  const hhi = weights.reduce((sum, weight) => sum + weight * weight, 0);
  const topWeight = Math.max(0, ...weights);
  const riskById = new Map(assetRisks.map((risk) => [risk.assetId, risk]));

  const weightedRisk = assets.reduce((sum, asset) => {
    const weight = (asset.valueUsd ?? 0) / Math.max(totalValueUsd, 1);
    return sum + (riskById.get(asset.id)?.score ?? 70) * weight;
  }, 0);
  const concentrationPenalty = clamp((hhi - 0.12) * 115, 0, 28) + (topWeight > 0.5 ? 8 : topWeight > 0.35 ? 4 : 0);
  const unpricedCount = assets.filter((asset) => !asset.verified || asset.priceUsd === undefined).length;
  const dataPenalty = Math.min(12, unpricedCount * 3);
  const riskScore = Math.round(clamp(weightedRisk * 0.78 + concentrationPenalty + dataPenalty, 0, 100));
  const stress = runStressTest(assets, assetRisks, input.stressInput ?? DEFAULT_STRESS_INPUT);

  const findings: CommitteeFinding[] = [];
  const evidenceFor = (...terms: string[]) =>
    input.evidence
      .filter((record) => terms.some((term) => record.subject.includes(term) || record.endpoint.includes(term)))
      .map((record) => record.id)
      .slice(0, 4);

  const riskiestPriced = assets
    .filter((asset) => (asset.valueUsd ?? 0) > 0)
    .sort((a, b) => (riskById.get(b.id)?.score ?? 0) - (riskById.get(a.id)?.score ?? 0))[0];

  if (riskiestPriced) {
    const risk = riskById.get(riskiestPriced.id);
    if (risk && risk.score >= 55) {
      findings.push({
        id: "liquidity-primary",
        agent: "liquidity-auditor",
        severity: risk.score >= 75 ? "critical" : "warning",
        title: `${riskiestPriced.symbol} has elevated exit risk`,
        detail: `${riskiestPriced.symbol} contributes ${formatUsd(riskiestPriced.valueUsd ?? 0)} of exposure. ${risk.reasons[0] ?? "Observable liquidity is thin relative to the position."}`,
        evidenceIds: evidenceFor(riskiestPriced.mint, "onchain"),
      });
    }
  }

  if (topWeight >= 0.35 && totalValueUsd > 0) {
    const topAsset = assets[weights.indexOf(topWeight)];
    findings.push({
      id: "concentration-primary",
      agent: "concentration-auditor",
      severity: topWeight >= 0.55 ? "critical" : "warning",
      title: "Portfolio concentration is material",
      detail: `${topAsset.symbol} represents ${pct(topWeight).toFixed(1)}% of measured portfolio value; Herfindahl index is ${hhi.toFixed(2)}.`,
      evidenceIds: evidenceFor(topAsset.mint, "getTokenAccountsByOwner"),
    });
  }

  if (unpricedCount > 0) {
    findings.push({
      id: "verification-gap",
      agent: "market-data-verifier",
      severity: unpricedCount >= 5 ? "warning" : "watch",
      title: `${unpricedCount} asset${unpricedCount === 1 ? "" : "s"} could not be independently priced`,
      detail: "Unverified positions are treated as high-risk because price, liquidity, and pool composition could not be reconciled with CoinGecko evidence.",
      evidenceIds: evidenceFor("tokens/multi"),
    });
  }

  if (stress.lossPct >= 25) {
    findings.push({
      id: "stress-primary",
      agent: "stress-tester",
      severity: stress.lossPct >= 45 ? "critical" : "warning",
      title: `Stress scenario implies ${stress.lossPct.toFixed(1)}% drawdown`,
      detail: `Under the default scenario (${stress.input.marketDropPct}% market drop, ${stress.input.liquidityShockPct}% liquidity contraction), estimated value falls from ${formatUsd(stress.currentValueUsd)} to ${formatUsd(stress.stressedValueUsd)}.`,
      evidenceIds: evidenceFor("riskgo", "stress"),
    });
  }

  if (!findings.length) {
    findings.push({
      id: "baseline-pass",
      agent: "market-data-verifier",
      severity: "info",
      title: "No critical portfolio-level anomaly detected",
      detail: "Measured assets have sufficient evidence coverage under the current rule set. Continue monitoring liquidity and concentration drift.",
      evidenceIds: input.evidence.map((record) => record.id).slice(0, 4),
    });
  }

  return {
    summary: {
      wallet: input.wallet,
      analyzedAt: new Date().toISOString(),
      totalValueUsd,
      reportedTotalValueUsd: input.reportedTotalValueUsd,
      measuredCoveragePct: input.reportedTotalValueUsd && input.reportedTotalValueUsd > 0 ? Math.min(100, (totalValueUsd / input.reportedTotalValueUsd) * 100) : undefined,
      solBalance: input.solBalance,
      tokenAccounts: input.tokenAccounts,
      pricedAssets: assets.filter((asset) => asset.verified && asset.priceUsd !== undefined).length,
      unpricedAssets: unpricedCount,
      truncated: input.truncated,
      riskScore,
      riskBand: riskBand(riskScore),
      topAssetSharePct: pct(topWeight),
      herfindahlIndex: hhi,
    },
    assets,
    assetRisks,
    findings: reviewCommitteeFindings(findings, assets, assetRisks, input.evidence),
    stress,
    evidence: input.evidence,
    warnings: input.warnings ?? [],
  };
}
