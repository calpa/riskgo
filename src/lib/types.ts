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
  source: "solana-rpc" | "coingecko" | "jupiter" | "riskgo";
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
}

export interface ApiError {
  error: string;
  detail?: string;
}
