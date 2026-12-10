#!/usr/bin/env node
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";

const [apiBase = "http://127.0.0.1:5173", outputPath = "docs/WALLET_VALIDATION.md"] = process.argv.slice(2);
const wallets = JSON.parse(readFileSync("validation/wallets.json", "utf8"));
mkdirSync("validation/results", { recursive: true });

async function scan(wallet) {
  const started = Date.now();
  try {
    const response = await fetch(`${apiBase.replace(/\/$/, "")}/api/analyze`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ address: wallet.address }),
    });
    const durationMs = Date.now() - started;
    const payload = await response.json().catch(() => ({}));
    return { wallet, ok: response.ok, status: response.status, durationMs, payload };
  } catch (error) {
    return { wallet, ok: false, status: 0, durationMs: Date.now() - started, payload: { error: error instanceof Error ? error.message : String(error) } };
  }
}

const results = [];
for (const wallet of wallets) {
  const result = await scan(wallet);
  if (result.ok) {
    writeFileSync(`validation/results/${wallet.id}.json`, JSON.stringify(result.payload, null, 2));
  }
  results.push(result);
  console.log(`${wallet.id}: HTTP ${result.status} in ${result.durationMs}ms`);
  await new Promise((resolve) => setTimeout(resolve, 400));
}

const fmtUsd = (value) => value === undefined ? "—" : `$${Number(value).toLocaleString(undefined, { maximumFractionDigits: 2 })}`;
const lines = [
  "# Solana wallet validation matrix",
  "",
  `Generated: ${new Date().toISOString()}`,
  `API base: \`${apiBase}\``,
  "",
  "The matrix intentionally mixes retail long-tail exposure, institutional scale, operational accounts, non-user authority accounts, empty wallets, and malformed input. It is designed to surface data-ingestion and interpretation failure modes rather than prove that one score is correct.",
  "",
  "| Case | Archetype | Expected | HTTP | Duration | Value | Coverage | Risk | Assets | Failure/observation |",
  "|---|---|---|---:|---:|---:|---:|---|---:|---|",
  ...results.map(({ wallet, ok, status, durationMs, payload }) => {
    const summary = payload.summary ?? {};
    const failure = ok
      ? `${summary.pricedAssets ?? 0} priced / ${summary.unpricedAssets ?? 0} unverified; warnings: ${(payload.warnings ?? []).length}`
      : String(payload.error ?? payload.detail ?? "request failed").replaceAll("|", "\\|");
    return `| ${wallet.id} | ${wallet.archetype.replaceAll("|", "\\|")} | ${wallet.expected.replaceAll("|", "\\|")} | ${status} | ${durationMs}ms | ${fmtUsd(summary.totalValueUsd)} | ${summary.measuredCoveragePct === undefined ? "—" : `${summary.measuredCoveragePct.toFixed(1)}%`} | ${summary.riskScore ?? "—"} ${summary.riskBand ?? ""} | ${summary.tokenAccounts ?? "—"} | ${failure} |`;
  }),
  "",
  "## Failure-mode checklist",
  "",
  "- Pagination must not silently drop holdings; truncated ingestion must produce a warning.",
  "- Empty wallets must return an explicit error or empty-state response, not a fake zero-risk analysis.",
  "- Institutional scale must remain bounded by batching/timeouts and must not block the worker indefinitely.",
  "- Unsupported mints must remain visible in aggregate because missing market evidence is itself risk evidence.",
  "- Executable-route absence must be phrased as route unavailability, not proof that an asset is impossible to trade anywhere.",
  "- Invalid addresses must be rejected before upstream API calls.",
  "",
  "## Raw success payloads",
  "",
  "Successful payloads are stored under `validation/results/` for local inspection. These files may be regenerated and should not be treated as stable fixtures because live market data changes.",
];
writeFileSync(outputPath, `${lines.join("\n")}\n`);
console.log(`Wrote ${outputPath}`);
