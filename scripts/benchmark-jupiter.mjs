#!/usr/bin/env node
import { readFileSync, writeFileSync } from "node:fs";

const USDC_MINT = "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v";
const WSOL_MINT = "So11111111111111111111111111111111111111112";
const JUPITER_QUOTE_URL = "https://lite-api.jup.ag/swap/v1/quote";

const [analysisPath = "/tmp/riskgo-live.json", outputPath = "docs/JUPITER_BENCHMARK.md"] = process.argv.slice(2);
const analysis = JSON.parse(readFileSync(analysisPath, "utf8"));
const riskByAsset = new Map(analysis.assetRisks.map((risk) => [risk.assetId, risk]));

function decimalToRaw(amount, decimals) {
  if (!Number.isFinite(amount) || amount <= 0 || decimals < 0 || decimals > 30) return undefined;
  let text = amount.toString().toLowerCase();
  if (text.includes("e")) {
    const [coefficient, exponentText] = text.split("e");
    const exponent = Number(exponentText);
    const [integer, fraction = ""] = coefficient.split(".");
    const digits = `${integer}${fraction}`.replace(/^0+/, "") || "0";
    const decimalIndex = integer.length + exponent;
    if (decimalIndex <= 0) text = `0.${"0".repeat(-decimalIndex)}${digits}`;
    else if (decimalIndex >= digits.length) text = `${digits}${"0".repeat(decimalIndex - digits.length)}`;
    else text = `${digits.slice(0, decimalIndex)}.${digits.slice(decimalIndex)}`;
  }
  const [integer, fraction = ""] = text.split(".");
  if (fraction.length > decimals) return undefined;
  const raw = `${integer}${fraction.padEnd(decimals, "0")}`.replace(/^0+/, "") || "0";
  return raw !== "0" ? raw : undefined;
}

function rawAmount(asset) {
  return decimalToRaw(asset.amount, asset.decimals ?? 0);
}

async function quote(asset, amount) {
  const params = new URLSearchParams({
    inputMint: asset.mint,
    outputMint: asset.mint === WSOL_MINT ? USDC_MINT : USDC_MINT,
    amount,
    slippageBps: "50",
  });
  const response = await fetch(`${JUPITER_QUOTE_URL}?${params}`, { headers: { accept: "application/json" } });
  if (!response.ok) throw new Error(`HTTP ${response.status}: ${(await response.text()).slice(0, 160)}`);
  return response.json();
}

const candidates = analysis.assets
  .filter((asset) => asset.verified && asset.priceUsd !== undefined && asset.valueUsd !== undefined && asset.mint !== USDC_MINT)
  .filter((asset) => asset.amount > 0)
  .slice(0, 12);

const rows = [];
for (const asset of candidates) {
  const risk = riskByAsset.get(asset.id);
  const amount = rawAmount(asset);
  if (!amount) {
    rows.push({ symbol: asset.symbol, mint: asset.mint, status: "unsafe raw amount" });
    continue;
  }
  try {
    const result = await quote(asset, amount);
    const jupiterImpact = Number(result.priceImpactPct);
    const modelImpact = risk?.poolExitImpactPct ?? risk?.exitImpactPct;
    rows.push({
      symbol: asset.symbol,
      mint: asset.mint,
      valueUsd: asset.valueUsd,
      amount: asset.amount,
      modelImpactPct: modelImpact,
      jupiterImpactPct: jupiterImpact,
      absErrorPct: modelImpact === undefined || !Number.isFinite(jupiterImpact) ? undefined : Math.abs(modelImpact - jupiterImpact),
      ratio: modelImpact === undefined || !Number.isFinite(jupiterImpact) || jupiterImpact === 0 ? undefined : modelImpact / jupiterImpact,
      routePlanCount: Array.isArray(result.routePlan) ? result.routePlan.length : undefined,
      routeLabels: Array.isArray(result.routePlan) ? result.routePlan.map((route) => route?.swapInfo?.label).filter(Boolean) : [],
      status: "quoted",
    });
  } catch (error) {
    rows.push({ symbol: asset.symbol, mint: asset.mint, valueUsd: asset.valueUsd, modelImpactPct: risk?.exitImpactPct, status: error instanceof Error ? error.message : String(error) });
  }
  await new Promise((resolve) => setTimeout(resolve, 250));
}

const quoted = rows.filter((row) => row.status === "quoted" && row.jupiterImpactPct !== undefined);
const comparable = quoted.filter((row) => row.modelImpactPct !== undefined);
const meanAbsError = comparable.length ? comparable.reduce((sum, row) => sum + row.absErrorPct, 0) / comparable.length : undefined;
const medianRatio = comparable.length
  ? comparable.map((row) => row.ratio).filter(Number.isFinite).sort((a, b) => a - b)[Math.floor(comparable.filter((row) => Number.isFinite(row.ratio)).length / 2)]
  : undefined;

const fmt = (value, digits = 4) => value === undefined || !Number.isFinite(value) ? "—" : Number(value).toFixed(digits);
const lines = [
  "# Jupiter executable-quote benchmark",
  "",
  `Generated: ${new Date().toISOString()}`,
  `Source analysis: \`${analysisPath}\``,
  `Quote endpoint: \`${JUPITER_QUOTE_URL}\``,
  "",
  "This benchmark compares RiskGo's pool-derived exit-impact estimate with Jupiter's executable-route `priceImpactPct` for the same full asset amount. It is a validation aid, not a trading recommendation.",
  "",
  "| Asset | Value USD | RiskGo impact % | Jupiter impact % | Abs error pp | Model/Jupiter ratio | Routes | Status |",
  "|---|---:|---:|---:|---:|---:|---:|---|",
  ...rows.map((row) => `| ${row.symbol} | ${fmt(row.valueUsd, 4)} | ${fmt(row.modelImpactPct)} | ${fmt(row.jupiterImpactPct)} | ${fmt(row.absErrorPct)} | ${fmt(row.ratio, 2)} | ${row.routePlanCount ?? "—"} | ${row.status} |`),
  "",
  `Quoted assets: ${quoted.length}/${rows.length}`,
  `Comparable assets: ${comparable.length}/${rows.length}`,
  `Mean absolute error: ${fmt(meanAbsError)} percentage points`,
  `Median model/Jupiter ratio: ${fmt(medianRatio, 2)}`,
  "",
  "Caveats: Jupiter may route across multiple venues and use liquidity absent from CoinGecko's returned top pools. Jupiter price impact is route-specific and time-varying. Unsupported or illiquid assets may not return a route. Full-position liquidation can exceed block/transaction limits in practice.",
  "",
  "```json",
  JSON.stringify({ generatedAt: new Date().toISOString(), rows, meanAbsError, medianRatio }, null, 2),
  "```",
];
writeFileSync(outputPath, `${lines.join("\n")}\n`);
console.log(lines.slice(0, 20 + rows.length).join("\n"));
console.log(`Wrote ${outputPath}`);
