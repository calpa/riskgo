import { ChangeEvent, FormEvent, useEffect, useMemo, useState } from "react";
import { DEFAULT_STRESS_INPUT, runStressTest } from "./lib/risk";
import { buildRiskReport } from "./lib/report";
import type { AgentReviewResult, AssetPosition, AssetRisk, ApiError, CommitteeFinding, PortfolioAnalysis, RiskBand, StressInput } from "./lib/types";

const SAMPLE_WALLET = "4kg8oh3jdNtn7j2wcS7TrUua31AgbLzDVkBZgTAe44aF";

function usd(value: number | undefined, compact = false): string {
  if (value === undefined || !Number.isFinite(value)) return "—";
  return new Intl.NumberFormat("en", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: value < 10 ? 4 : 2,
    notation: compact && Math.abs(value) >= 100_000 ? "compact" : "standard",
  }).format(value);
}

function number(value: number | undefined, maximumFractionDigits = 2): string {
  if (value === undefined || !Number.isFinite(value)) return "—";
  return new Intl.NumberFormat("en", { maximumFractionDigits }).format(value);
}

function percent(value: number | undefined, digits = 1): string {
  if (value === undefined || !Number.isFinite(value)) return "—";
  return `${value.toFixed(digits)}%`;
}

function short(value: string, left = 6, right = 4): string {
  if (value.length <= left + right + 3) return value;
  return `${value.slice(0, left)}…${value.slice(-right)}`;
}

function bandClass(band: RiskBand): string {
  return `band band-${band}`;
}

function severityClass(severity: CommitteeFinding["severity"]): string {
  return `severity severity-${severity}`;
}

function RiskDial({ score, band }: { score: number; band: RiskBand }) {
  const color = band === "low" ? "#34d399" : band === "moderate" ? "#facc15" : band === "high" ? "#fb923c" : "#fb7185";
  return (
    <div className="dial" style={{ background: `conic-gradient(${color} ${score * 3.6}deg, rgba(255,255,255,.08) 0deg)` }}>
      <div className="dial-inner">
        <span>{score}</span>
        <small>/100</small>
      </div>
    </div>
  );
}

function AssetRow({ asset, total, risk }: { asset: AssetPosition; total: number; risk?: AssetRisk }) {
  const share = total > 0 ? ((asset.valueUsd ?? 0) / total) * 100 : 0;
  return (
    <div className="asset-row">
      <div className="asset-main">
        <div className="asset-icon">{asset.symbol.slice(0, 2).toUpperCase()}</div>
        <div>
          <div className="asset-title">
            <strong>{asset.symbol}</strong>
            <span className={`asset-class asset-${asset.assetClass}`}>{asset.assetClass}</span>
            {!asset.verified && <span className="asset-class asset-unverified">unverified</span>}
          </div>
          <div className="asset-subtitle">{asset.name} · {short(asset.mint)}</div>
        </div>
      </div>
      <div className="asset-metrics">
        <span>{number(asset.amount, asset.amount > 1000 ? 0 : 4)}</span>
        <strong>{usd(asset.valueUsd, true)}</strong>
      </div>
      <div className="share-bar" aria-label={`${asset.symbol} portfolio share ${share.toFixed(1)}%`}>
        <span style={{ width: `${Math.min(100, share)}%` }} />
      </div>
      <div className="asset-footnote">
        <span>{percent(share)} of measured value</span>
        <span>{asset.liquidityUsd !== undefined ? `${usd(asset.liquidityUsd, true)} visible liquidity` : "liquidity unavailable"}</span>
      </div>
      <details className="asset-details">
        <summary>Evidence and risk inputs</summary>
        <div className="detail-grid">
          <div><span>Risk score</span><strong>{risk ? `${risk.score}/100` : "—"}</strong></div>
          <div><span>Exit impact</span><strong>{risk?.exitImpactPct !== undefined ? percent(risk.exitImpactPct) : "—"}</strong></div>
          <div><span>Impact source</span><strong>{risk?.exitImpactSource ?? "—"}</strong></div>
          <div><span>Liquidity coverage</span><strong>{risk?.liquidityCoverage !== undefined ? `${risk.liquidityCoverage.toFixed(2)}×` : "—"}</strong></div>
          <div><span>Dominant pool</span><strong>{risk?.dominantPoolShare !== undefined ? percent(risk.dominantPoolShare * 100) : "—"}</strong></div>
        </div>
        {risk?.reasons.length ? <ul className="reason-list">{risk.reasons.map((reason) => <li key={reason}>{reason}</li>)}</ul> : null}
        {asset.executionRouteLabels?.length ? <p className="method-note">Executable route venues: {asset.executionRouteLabels.join(" → ")}. Jupiter quote measures route price impact for the full position at observation time.</p> : null}
        {asset.executionTradable === false ? <p className="method-note warning-text">Jupiter returned no executable route for this asset; RiskGo falls back to CoinGecko pool evidence where available and treats missing compositional evidence as risk.</p> : null}
        {asset.pools.length > 0 ? (
          <div className="pool-table">
            {asset.pools.slice(0, 4).map((pool) => (
              <div className="pool-row" key={pool.id}>
                <div>
                  <strong>{pool.name ?? short(pool.address)}</strong>
                  <span>{short(pool.address)} · {pool.tokenSide ?? "unknown"} side</span>
                </div>
                <div>
                  <span>{usd(pool.reserveUsd, true)} reserve</span>
                  <span>{usd(pool.volume24hUsd, true)} 24h volume</span>
                  <span>{pool.tokenBalance !== undefined ? `${number(pool.tokenBalance, 2)} token balance` : "composition unavailable"}</span>
                </div>
              </div>
            ))}
          </div>
        ) : <p className="method-note">No detailed pool composition was returned for this mint. Risk treatment falls back to wallet-level evidence and verification penalties.</p>}
        <div className="evidence-links">
          <span>Inputs:</span>
          <code>mint {short(asset.mint, 10, 8)}</code>
          {asset.coingeckoCoinId && <code>coingecko {asset.coingeckoCoinId}</code>}
          <code>{asset.tokenAccountCount} account(s)</code>
          {asset.coverageStatus && <code>coverage {asset.coverageStatus}</code>}
        </div>
      </details>
    </div>
  );
}

type AssetGroupId = "core" | "longTail" | "dust" | "unverified";

function groupForAsset(asset: AssetPosition, total: number): AssetGroupId {
  if (!asset.verified || asset.priceUsd === undefined) return "unverified";
  const value = asset.valueUsd ?? 0;
  const share = total > 0 ? value / total : 0;
  if (share >= 0.05 || value >= 500) return "core";
  if (value >= 1) return "longTail";
  return "dust";
}

const groupMeta: Record<AssetGroupId, { title: string; description: string; defaultOpen: boolean }> = {
  core: { title: "Core positions", description: "Material verified exposure above 5% of portfolio value or $500.", defaultOpen: true },
  longTail: { title: "Long-tail positions", description: "Verified positions with value above $1 but below core-materiality thresholds.", defaultOpen: true },
  dust: { title: "Verified dust", description: "Priced positions below $1. They are collapsed for readability but remain in risk calculations.", defaultOpen: false },
  unverified: { title: "Unverified / unsupported", description: "Assets without reliable price or detailed market evidence. Hidden visually, not mathematically: verification penalties still affect the score.", defaultOpen: false },
};

function AssetGroup({ id, assets, total, riskByAsset }: { id: AssetGroupId; assets: AssetPosition[]; total: number; riskByAsset: Map<string, AssetRisk> }) {
  const [open, setOpen] = useState(groupMeta[id].defaultOpen);
  if (!assets.length) return null;
  const value = assets.reduce((sum, asset) => sum + (asset.valueUsd ?? 0), 0);
  const meta = groupMeta[id];
  return (
    <section className={`asset-group asset-group-${id}`}>
      <button className="asset-group-header" type="button" onClick={() => setOpen(!open)} aria-expanded={open}>
        <div>
          <strong>{meta.title}</strong>
          <span>{meta.description}</span>
        </div>
        <div>
          <strong>{assets.length}</strong>
          <span>{usd(value, true)}</span>
          <span>{open ? "Hide" : "Show"}</span>
        </div>
      </button>
      {open && <div className="asset-list">{assets.map((asset) => <AssetRow key={asset.id} asset={asset} total={total} risk={riskByAsset.get(asset.id)} />)}</div>}
    </section>
  );
}

function FindingCard({ finding }: { finding: CommitteeFinding }) {
  return (
    <article className="finding">
      <div className="finding-top">
        <span className={severityClass(finding.severity)}>{finding.severity}</span>
        <span className="agent-name">{finding.agent.replaceAll("-", " ")}</span>
      </div>
      <h3>{finding.title}</h3>
      <p>{finding.detail}</p>
      {finding.evidenceIds.length > 0 && <div className="evidence-links">Evidence: {finding.evidenceIds.map((id) => <code key={id}>{id}</code>)}</div>}
    </article>
  );
}

function AgentReviewPanel({ review }: { review?: AgentReviewResult }) {
  if (!review) return null;
  const usageTokens = review.transcripts.reduce((sum, transcript) => sum + (transcript.usageTokens ?? 0), 0);
  const shortModel = (model: string) => model.split("/").pop() ?? model;
  const modelLabel = review.criticModel && review.criticModel !== review.model
    ? `${shortModel(review.model)} + ${shortModel(review.criticModel)} critic`
    : shortModel(review.model);
  return (
    <section className="panel agent-review-panel">
      <div className="section-heading compact">
        <div>
          <span className="eyebrow">Agent review</span>
          <h2>Workers AI critic loop</h2>
        </div>
        <span className={`agent-status agent-status-${review.status}`}>{review.status}</span>
      </div>
      <div className="agent-meta">
        <span>{review.reviewerCount} reviewers + critic</span>
        <span>{review.latencyMs}ms</span>
        <span>{usageTokens ? `${usageTokens.toLocaleString()} model tokens` : "token usage unavailable"}</span>
        <span>{modelLabel}</span>
      </div>
      {review.warnings.length > 0 && (
        <div className="agent-warnings">
          {review.warnings.slice(0, 3).map((warning) => <p key={warning}>{warning}</p>)}
        </div>
      )}
      {review.claims.length > 0 ? (
        <div className="agent-claims">
          {review.claims.map((claim) => (
            <article className={`agent-claim agent-claim-${claim.disposition}`} key={claim.id}>
              <div className="agent-claim-top">
                <span>{claim.lens.replaceAll("-", " ")}</span>
                <strong>{claim.disposition}</strong>
              </div>
              <p>{claim.claim}</p>
              <div className="evidence-links">Evidence: {claim.evidenceIds.map((id) => <code key={id}>{id}</code>)}</div>
              {claim.criticRationale && <small>Critic: {claim.criticRationale}</small>}
            </article>
          ))}
        </div>
      ) : <p className="method-note">No citation-valid agent claims were published. Deterministic committee output remains authoritative.</p>}
      {review.disagreements.length > 0 && (
        <div className="agent-disagreements">
          <strong>Critic disagreements</strong>
          {review.disagreements.map((item) => <p key={item}>{item}</p>)}
        </div>
      )}
    </section>
  );
}

function StressPanel({ analysis, stressInput, setStressInput }: { analysis: PortfolioAnalysis; stressInput: StressInput; setStressInput: (input: StressInput) => void }) {
  const stress = useMemo(() => runStressTest(analysis.assets, analysis.assetRisks, stressInput), [analysis, stressInput]);
  const update = (key: keyof StressInput) => (event: ChangeEvent<HTMLInputElement>) => {
    setStressInput({ ...stressInput, [key]: Number(event.target.value) });
  };

  return (
    <section className="panel stress-panel">
      <div className="section-heading">
        <div>
          <span className="eyebrow">Interactive stress test</span>
          <h2>How much can actually be recovered?</h2>
        </div>
        <button className="ghost-button" onClick={() => setStressInput(DEFAULT_STRESS_INPUT)}>Reset</button>
      </div>

      <div className="stress-grid">
        <label>
          <span>Market drawdown <strong>{stressInput.marketDropPct}%</strong></span>
          <input type="range" min="0" max="80" value={stressInput.marketDropPct} onChange={update("marketDropPct")} />
        </label>
        <label>
          <span>Liquidity contraction <strong>{stressInput.liquidityShockPct}%</strong></span>
          <input type="range" min="0" max="100" value={stressInput.liquidityShockPct} onChange={update("liquidityShockPct")} />
        </label>
        <label>
          <span>Stablecoin depeg <strong>{stressInput.stablecoinDepegPct}%</strong></span>
          <input type="range" min="0" max="25" value={stressInput.stablecoinDepegPct} onChange={update("stablecoinDepegPct")} />
        </label>
      </div>

      <div className="stress-result">
        <div>
          <span>Estimated remaining value</span>
          <strong>{usd(stress.stressedValueUsd)}</strong>
        </div>
        <div>
          <span>Scenario loss</span>
          <strong className="loss">-{percent(stress.lossPct)}</strong>
        </div>
      </div>

      <div className="stress-assets">
        {stress.assets.slice(0, 5).map((asset) => (
          <div className="stress-asset" key={asset.assetId}>
            <span>{asset.symbol}</span>
            <div className="stress-bar"><span style={{ width: `${Math.min(100, asset.lossPct)}%` }} /></div>
            <strong>-{percent(asset.lossPct)}</strong>
          </div>
        ))}
      </div>
      <p className="method-note">Simplified scenario model for hackathon validation. Production calibration should use historical market data, executable quotes, and pool-specific slippage curves.</p>
    </section>
  );
}

function downloadReport(analysis: PortfolioAnalysis) {
  const report = buildRiskReport(analysis);
  const blob = new Blob([JSON.stringify(report, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `riskgo-report-${analysis.summary.wallet.slice(0, 8)}-${analysis.summary.analyzedAt.slice(0, 10)}.json`;
  link.click();
  URL.revokeObjectURL(url);
}

function Dashboard({ analysis, onReset }: { analysis: PortfolioAnalysis; onReset: () => void }) {
  const [stressInput, setStressInput] = useState<StressInput>(DEFAULT_STRESS_INPUT);
  const riskByAsset = new Map(analysis.assetRisks.map((risk) => [risk.assetId, risk]));
  const total = analysis.summary.totalValueUsd;

  return (
    <main className="dashboard">
      <section className="summary-grid">
        <div className="summary-card primary-card">
          <span>Measured portfolio value</span>
          <strong>{usd(total)}</strong>
          <small>{analysis.summary.pricedAssets} priced assets · {analysis.summary.unpricedAssets} unverified{analysis.summary.measuredCoveragePct !== undefined ? ` · ${analysis.summary.measuredCoveragePct.toFixed(1)}% measured` : ""}</small>
        </div>
        <div className="summary-card risk-card">
          <span>Portfolio risk score</span>
          <div className="risk-score-row">
            <RiskDial score={analysis.summary.riskScore} band={analysis.summary.riskBand} />
            <div>
              <strong className={bandClass(analysis.summary.riskBand)}>{analysis.summary.riskBand}</strong>
              <small>higher means riskier</small>
            </div>
          </div>
        </div>
        <div className="summary-card">
          <span>Top asset share</span>
          <strong>{percent(analysis.summary.topAssetSharePct)}</strong>
          <small>HHI {analysis.summary.herfindahlIndex.toFixed(2)}</small>
        </div>
        <div className="summary-card">
          <span>Default stress loss</span>
          <strong className="loss">-{percent(analysis.stress.lossPct)}</strong>
          <small>{usd(analysis.stress.lossUsd)} at risk</small>
        </div>
      </section>

      {analysis.warnings.length > 0 && (
        <section className="warnings">
          {analysis.warnings.map((warning) => <div key={warning}>{warning}</div>)}
        </section>
      )}

      <div className="content-grid">
        <div className="left-column">
          <section className="panel">
            <div className="section-heading">
              <div>
                <span className="eyebrow">Asset exposure</span>
                <h2>Positions, liquidity and verification</h2>
              </div>
              <div className="button-row">
                <button className="ghost-button" onClick={() => downloadReport(analysis)}>Download report</button>
                <button className="ghost-button" onClick={onReset}>New scan</button>
              </div>
            </div>
            <div className="asset-groups">
              {(["core", "longTail", "dust", "unverified"] as AssetGroupId[]).map((groupId) => (
                <AssetGroup
                  key={groupId}
                  id={groupId}
                  assets={analysis.assets.filter((asset) => groupForAsset(asset, total) === groupId)}
                  total={total}
                  riskByAsset={riskByAsset}
                />
              ))}
            </div>
          </section>

          <StressPanel analysis={analysis} stressInput={stressInput} setStressInput={setStressInput} />
        </div>

        <aside className="right-column">
          <section className="panel">
            <div className="section-heading compact">
              <div>
                <span className="eyebrow">Risk committee</span>
                <h2>Independent evidence lenses</h2>
              </div>
            </div>
            <div className="findings">
              {analysis.findings.map((finding) => <FindingCard key={finding.id} finding={finding} />)}
            </div>
          </section>

          <AgentReviewPanel review={analysis.agentReview} />

          <section className="panel evidence-panel">
            <span className="eyebrow">Evidence registry</span>
            <h2>Every conclusion links back to data</h2>
            {analysis.evidence.map((record) => (
              <article className="evidence-record" key={record.id}>
                <div>
                  <strong>{record.id}</strong>
                  <span>{record.source}</span>
                </div>
                <p>{record.note}</p>
                <code>{record.endpoint}</code>
                {record.digest && <small>sha256 {short(record.digest, 12, 8)}</small>}
              </article>
            ))}
          </section>

          <section className="panel methodology">
            <span className="eyebrow">Methodology</span>
            <h2>Deterministic first, LLM second</h2>
            <p>RiskGo calculates concentration, exit impact, liquidity coverage and stress losses in deterministic code. Workers AI reviewer lenses independently interpret those outputs; every published claim must cite a valid evidence ID, and critic disagreement is shown instead of hidden.</p>
            <div className="risk-table">
              {analysis.assetRisks.slice(0, 5).map((risk) => {
                const asset = analysis.assets.find((item) => item.id === risk.assetId);
                return (
                  <div key={risk.assetId}>
                    <span>{asset?.symbol ?? risk.assetId}</span>
                    <strong>{risk.score}/100</strong>
                    <small>{risk.exitImpactPct !== undefined ? `${percent(risk.exitImpactPct)} est. exit impact` : "exit impact unavailable"}</small>
                  </div>
                );
              })}
            </div>
          </section>
        </aside>
      </div>
    </main>
  );
}

export default function App() {
  const [address, setAddress] = useState("");
  const [analysis, setAnalysis] = useState<PortfolioAnalysis | null>(null);
  const [loading, setLoading] = useState<"wallet" | "demo" | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (analysis) document.querySelector(".dashboard")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [analysis]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const wallet = params.get("wallet");
    if (params.get("demo") === "1") {
      void loadDemo();
    } else if (wallet) {
      setAddress(wallet);
      void analyzeWalletAddress(wallet);
    }
  }, []);

  async function loadDemo() {
    setLoading("demo");
    setErrorMessage(null);
    try {
      const response = await fetch("/api/demo");
      if (!response.ok) throw new Error(`Demo request failed with HTTP ${response.status}`);
      setAnalysis(await response.json());
    } catch (cause) {
      setErrorMessage(cause instanceof Error ? cause.message : "Unable to load demo");
    } finally {
      setLoading(null);
    }
  }

  async function analyzeWalletAddress(walletAddress: string) {
    setLoading("wallet");
    setErrorMessage(null);
    try {
      const response = await fetch("/api/analyze", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ address: walletAddress }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error((payload as ApiError).detail ?? (payload as ApiError).error ?? `HTTP ${response.status}`);
      setAnalysis(payload as PortfolioAnalysis);
    } catch (cause) {
      setErrorMessage(cause instanceof Error ? cause.message : "Wallet analysis failed");
    } finally {
      setLoading(null);
    }
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!address.trim()) return;
    await analyzeWalletAddress(address.trim());
  }

  return (
    <div className="app-shell">
      <header className="hero">
        <nav>
          <div className="brand"><span>R</span>RiskGo</div>
          <div className="nav-meta">CoinGecko API × Solana · Long Tail Hackathon</div>
        </nav>
        <div className="hero-grid">
          <div className="hero-copy">
            <span className="eyebrow">Verifiable risk intelligence</span>
            <h1>Bloomberg-style risk infrastructure for Solana’s long tail.</h1>
            <p>Scan a wallet, reconcile SPL positions with CoinGecko market and pool evidence, then quantify liquidity, concentration and stress loss before the market does it for you.</p>
            <form className="scan-form" onSubmit={submit}>
              <input value={address} onChange={(event) => setAddress(event.target.value)} placeholder="Solana wallet address" spellCheck={false} />
              <button type="submit" disabled={loading !== null}>{loading === "wallet" ? "Scanning…" : "Scan wallet"}</button>
            </form>
            <div className="hero-actions">
              <button className="text-button" type="button" onClick={() => setAddress(SAMPLE_WALLET)}>Use sample address</button>
              <button className="text-button" type="button" onClick={loadDemo} disabled={loading !== null}>{loading === "demo" ? "Loading…" : "Open demo portfolio"}</button>
            </div>
            {errorMessage && <div className="error-box">{errorMessage}</div>}
          </div>
          <div className="hero-card">
            <span className="eyebrow">Risk committee output</span>
            <div className="terminal-line"><span>liquidity auditor</span><strong>exit impact verified</strong></div>
            <div className="terminal-line"><span>concentration auditor</span><strong>HHI cross-check</strong></div>
            <div className="terminal-line"><span>market verifier</span><strong>CoinGecko evidence</strong></div>
            <div className="terminal-line"><span>adversarial critic</span><strong>Workers AI review</strong></div>
            <div className="terminal-line"><span>stress tester</span><strong>recovery estimate</strong></div>
            <div className="hero-metric">
              <small>Coverage</small>
              <strong>52M+ tokens · 360+ networks</strong>
              <p><a href="https://www.coingecko.com/en/api" target="_blank" rel="noreferrer">Data provided by CoinGecko</a>. Solana positions observed through onchain wallet data, with RPC fallback.</p>
            </div>
          </div>
        </div>
      </header>

      {analysis ? <Dashboard analysis={analysis} onReset={() => setAnalysis(null)} /> : (
        <section className="empty-state">
          <div>
            <span className="eyebrow">Product thesis</span>
            <h2>Not another trading bot. Financial infrastructure.</h2>
            <p>RiskGo focuses on the question long-tail portfolios actually need answered: if liquidity disappears, how much of the paper value is real?</p>
          </div>
          <div className="principles">
            <article><strong>Observe</strong><span>Solana token accounts</span></article>
            <article><strong>Enrich</strong><span>CoinGecko token + pool data</span></article>
            <article><strong>Quantify</strong><span>Deterministic risk engine</span></article>
            <article><strong>Verify</strong><span>Evidence-linked findings</span></article>
          </div>
        </section>
      )}

      <footer>
        <span>RiskGo · analytics only, not financial advice</span>
        <span><a href="https://www.coingecko.com/en/api" target="_blank" rel="noreferrer">Data provided by CoinGecko</a> · Built for Solana</span>
      </footer>
    </div>
  );
}
