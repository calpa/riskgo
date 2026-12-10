#!/usr/bin/env node
import { readdirSync, readFileSync, writeFileSync } from "node:fs";

const outputPath = process.argv[2] ?? "docs/COVERAGE_MATRIX.md";
const files = readdirSync("validation/results").filter((file) => file.endsWith(".json"));
const byMint = new Map();
for (const file of files) {
  const analysis = JSON.parse(readFileSync(`validation/results/${file}`, "utf8"));
  for (const asset of analysis.assets ?? []) {
    if (!byMint.has(asset.mint)) byMint.set(asset.mint, { ...asset, sourceWallet: file.replace(/\.json$/, "") });
  }
}
const assets = [...byMint.values()];
const counts = {};
for (const asset of assets) {
  const key = asset.coverageStatus ?? "legacy-unclassified";
  counts[key] = (counts[key] ?? 0) + 1;
}
const order = ["native", "full", "partial", "wallet-price-only", "missing", "legacy-unclassified"];
const sampleMissing = assets.filter((asset) => asset.coverageStatus === "missing" || asset.coverageStatus === "wallet-price-only").slice(0, 20);
const lines = [
  "# CoinGecko Solana coverage matrix",
  "",
  `Generated: ${new Date().toISOString()}`,
  `Unique mints/assets sampled: ${assets.length}`,
  "Sources: production validation outputs in `validation/results/`.",
  "",
  "Coverage definitions:",
  "",
  "- `native`: native SOL/WSOL handling, not a contract-mint enrichment result",
  "- `full`: detailed CoinGecko token record plus pool-composition evidence",
  "- `partial`: detailed CoinGecko token record without pool-composition evidence",
  "- `wallet-price-only`: wallet-balance row had price/value, but detailed token/pool record was unavailable",
  "- `missing`: no detailed token/pool record and no reliable wallet-level price",
  "",
  "| Coverage | Count | Share |",
  "|---|---:|---:|",
  ...order.filter((key) => counts[key]).map((key) => `| ${key} | ${counts[key]} | ${((counts[key] / assets.length) * 100).toFixed(1)}% |`),
  "",
  "## Missing or wallet-price-only sample",
  "",
  "| Asset | Symbol | Source case | Value USD | Coverage |",
  "|---|---|---|---:|---|",
  ...sampleMissing.map((asset) => `| ${asset.mint} | ${asset.symbol} | ${asset.sourceWallet} | ${asset.valueUsd === undefined ? "—" : asset.valueUsd.toFixed(4)} | ${asset.coverageStatus} |`),
  "",
  "Interpretation: missing coverage is not hidden. It contributes to verification penalties, committee findings, warnings, and long-tail risk grouping. Large validation wallets intentionally over-represent liquid majors in top positions; the retail sample is more important for unsupported long-tail coverage.",
];
writeFileSync(outputPath, `${lines.join("\n")}\n`);
console.log(`Wrote ${outputPath} from ${assets.length} unique assets`);
