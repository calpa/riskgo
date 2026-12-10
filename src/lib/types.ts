export type RiskBand = "low" | "moderate" | "high" | "critical";
export type AssetClass = "sol" | "stablecoin" | "major" | "long-tail" | "unknown";

export interface PoolEvidence {
  id: string;
  address: string;
  name?: string;
  reserveUsd: number;
  volume24hUsd: number;
  tokenBalance?: number;
  tokenSide?: "base" | "quote" | "unknown";
  priceChange24h?: number;
}

export interface AssetPosition {
  id: string;
  mint: string;
  symbol: string;
  name: string;
  decimals: number;
  amount: number;
  priceUsd?: number;
  valueUsd?: number;
  imageUrl?: string;
  marketCapUsd?: number;
  fdvUsd?: number;
  liquidityUsd?: number;
  volume24hUsd?: number;
  priceChange24h?: number;
  executionImpactPct?: number;
  executionTradable?: boolean;
  executionRouteLabels?: string[];
  lastTradeTimestamp?: number;
  coingeckoCoinId?: string;
  coverageStatus?: "native" | "full" | "partial" | "wallet-price-only" | "missing";
  assetClass: AssetClass;
  verified: boolean;
  pools: PoolEvidence[];
  tokenAccountCount: number;
}

export interface AssetRisk {
  assetId: string;
  score: number;
  exitImpactPct?: number;
  poolExitImpactPct?: number;
  exitImpactSource?: "jupiter" | "coingecko-pool" | "unavailable";
  liquidityCoverage?: number;
  dominantPoolShare?: number;
  reasons: string[];
}

export interface EvidenceRecord {
  id: string;
  source: "solana-rpc" | "coingecko" | "jupiter" | "riskgo" | "workers-ai";
  subject: string;
  endpoint: string;
  observedAt: string;
  digest?: string;
  note: string;
}

export interface CommitteeFinding {
  id: string;
  agent: "liquidity-auditor" | "concentration-auditor" | "market-data-verifier" | "stress-tester";
  severity: "info" | "watch" | "warning" | "critical";
  title: string;
  detail: string;
  evidenceIds: string[];
}

export type AgentReviewLens = "liquidity-microstructure" | "concentration-and-behavior" | "data-quality" | "adversarial-critic";
export type AgentReviewDisposition = "accepted" | "conflicted" | "rejected";

export interface AgentReviewClaim {
  id: string;
  lens: Exclude<AgentReviewLens, "adversarial-critic">;
  claim: string;
  evidenceIds: string[];
  confidence: "low" | "medium" | "high";
  severity: "info" | "watch" | "warning" | "critical";
  disposition: AgentReviewDisposition;
  criticRationale?: string;
}

export interface AgentReviewTranscript {
  lens: AgentReviewLens;
  model: string;
  promptDigest: string;
  responseDigest?: string;
  latencyMs: number;
  usageTokens?: number;
  responseExcerpt?: string;
  responseText?: string;
  retriedAfterFailure?: boolean;
  error?: string;
}

export interface AgentReviewResult {
  status: "completed" | "degraded" | "disabled" | "failed";
  provider: "cloudflare-workers-ai";
  model: string;
  criticModel?: string;
  reviewerCount: number;
  latencyMs: number;
  promptDigest: string;
  responseDigest?: string;
  claims: AgentReviewClaim[];
  disagreements: string[];
  warnings: string[];
  transcripts: AgentReviewTranscript[];
}

export interface StressInput {
  marketDropPct: number;
  liquidityShockPct: number;
  stablecoinDepegPct: number;
}

export interface StressAssetResult {
  assetId: string;
  symbol: string;
  currentValueUsd: number;
  stressedValueUsd: number;
  lossUsd: number;
  lossPct: number;
}

export interface StressResult {
  input: StressInput;
  currentValueUsd: number;
  stressedValueUsd: number;
  lossUsd: number;
  lossPct: number;
  assets: StressAssetResult[];
}

export interface PortfolioSummary {
  wallet: string;
  analyzedAt: string;
  totalValueUsd: number;
  reportedTotalValueUsd?: number;
  measuredCoveragePct?: number;
  solBalance: number;
  tokenAccounts: number;
  pricedAssets: number;
  unpricedAssets: number;
  truncated: boolean;
  riskScore: number;
  riskBand: RiskBand;
  topAssetSharePct: number;
  herfindahlIndex: number;
}

export interface PortfolioAnalysis {
  summary: PortfolioSummary;
  assets: AssetPosition[];
  assetRisks: AssetRisk[];
  findings: CommitteeFinding[];
  stress: StressResult;
  evidence: EvidenceRecord[];
  warnings: string[];
  agentReview?: AgentReviewResult;
}

export interface ApiError {
  error: string;
  detail?: string;
}
