import type {
  AgentReviewClaim,
  AgentReviewDisposition,
  AgentReviewLens,
  AgentReviewResult,
  AgentReviewTranscript,
  EvidenceRecord,
  PortfolioAnalysis,
} from "../src/lib/types";

export const AGENT_REVIEW_MODEL = "@cf/meta/llama-3.1-8b-instruct-fast" as const;
export const AGENT_REVIEW_CRITIC_MODEL = "@cf/meta/llama-3.1-8b-instruct-fast" as const;
export const AGENT_REVIEW_PROVIDER = "cloudflare-workers-ai" as const;

const REVIEWER_TIMEOUT_MS = 5_000;
const CRITIC_TIMEOUT_MS = 5_000;
const REVIEWER_MAX_TOKENS = 512;
const CRITIC_MAX_TOKENS = 520;
const REVIEW_CACHE_TTL_MS = 5 * 60_000;
const MAX_CLAIMS_PER_REVIEWER = 1;

type AgentReviewEnv = {
  AI?: Ai;
  AGENT_REVIEW_ENABLED?: string;
};

type ReviewerLens = Exclude<AgentReviewLens, "adversarial-critic">;

type ModelRunResult = {
  text?: string;
  usageTokens?: number;
  latencyMs: number;
  error?: string;
  retriedAfterFailure?: boolean;
};

const reviewCache = new Map<string, { result: AgentReviewResult; expiresAt: number }>();
const MAX_REVIEW_CACHE_ENTRIES = 100;

function cacheReview(key: string, result: AgentReviewResult) {
  if (reviewCache.size >= MAX_REVIEW_CACHE_ENTRIES) {
    const oldestKey = reviewCache.keys().next().value;
    if (oldestKey) reviewCache.delete(oldestKey);
  }
  reviewCache.set(key, { result, expiresAt: Date.now() + REVIEW_CACHE_TTL_MS });
}

async function sha256(text: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

function clipped(value: string, max = 240): string {
  const compact = value.replace(/\s+/g, " ").trim();
  return compact.length > max ? `${compact.slice(0, max - 1)}…` : compact;
}

function round(value: number | undefined, digits = 4): number | undefined {
  if (value === undefined || !Number.isFinite(value)) return undefined;
  return Number(value.toFixed(digits));
}

function compactAsset(analysis: PortfolioAnalysis) {
  const riskByAsset = new Map(analysis.assetRisks.map((risk) => [risk.assetId, risk]));
  return analysis.assets
    .slice()
    .sort((a, b) => (b.valueUsd ?? 0) - (a.valueUsd ?? 0))
    .slice(0, 6)
    .map((asset) => {
      const risk = riskByAsset.get(asset.id);
      return {
        symbol: asset.symbol,
        valueUsd: round(asset.valueUsd, 2),
        verified: asset.verified,
        coverageStatus: asset.coverageStatus,
        liquidityUsd: round(asset.liquidityUsd, 0),
        executionImpactPct: round(asset.executionImpactPct, 2),
        executionTradable: asset.executionTradable,
        poolCount: asset.pools.length,
        riskScore: risk?.score,
        exitImpactPct: round(risk?.exitImpactPct, 2),
        exitImpactSource: risk?.exitImpactSource,
      };
    });
}

export function buildAgentReviewBundle(analysis: PortfolioAnalysis) {
  return {
    instructions: {
      numericAuthority: "Deterministic TypeScript outputs are authoritative. Agents may interpret and critique evidence but must not change scores, prices, impact, or stress numbers.",
      validEvidenceIds: analysis.evidence.map((record) => record.id),
    },
    summary: {
      totalValueUsd: round(analysis.summary.totalValueUsd, 2),
      reportedTotalValueUsd: round(analysis.summary.reportedTotalValueUsd, 2),
      measuredCoveragePct: round(analysis.summary.measuredCoveragePct, 2),
      tokenAccounts: analysis.summary.tokenAccounts,
      pricedAssets: analysis.summary.pricedAssets,
      unpricedAssets: analysis.summary.unpricedAssets,
      truncated: analysis.summary.truncated,
      riskScore: analysis.summary.riskScore,
      riskBand: analysis.summary.riskBand,
      topAssetSharePct: round(analysis.summary.topAssetSharePct, 2),
      herfindahlIndex: round(analysis.summary.herfindahlIndex, 4),
    },
    warnings: analysis.warnings.slice(0, 4).map((warning) => clipped(warning, 180)),
    stress: {
      input: analysis.stress.input,
      currentValueUsd: round(analysis.stress.currentValueUsd, 2),
      stressedValueUsd: round(analysis.stress.stressedValueUsd, 2),
      lossPct: round(analysis.stress.lossPct, 2),
      largestLosses: analysis.stress.assets.slice(0, 3).map((asset) => ({ symbol: asset.symbol, lossPct: round(asset.lossPct, 2) })),
    },
    topAssets: compactAsset(analysis),
    deterministicFindings: analysis.findings.slice(0, 5).map((finding) => ({
      id: finding.id,
      agent: finding.agent,
      severity: finding.severity,
      title: clipped(finding.title, 110),
      evidenceIds: finding.evidenceIds,
    })),
    evidenceManifest: analysis.evidence.map((record) => ({
      id: record.id,
      source: record.source,
      endpoint: clipped(record.endpoint, 100),
      digestPrefix: record.digest?.slice(0, 16),
      note: clipped(record.note, 180),
    })),
  };
}

function reviewerInstruction(lens: ReviewerLens): string {
  const focus = {
    "liquidity-microstructure": "Focus only on executable-route evidence, pool depth, impact uncertainty, and whether paper value can be realized. If no-route assets are present, state the exact count and name up to two symbols; distinguish executable routes for major positions from missing routes. Do not make concentration or data-coverage claims. Do not assume absence of one route proves an asset can never trade.",
    "concentration-and-behavior": "Focus only on portfolio concentration, asset-role mix, long-tail/dust/unverified exposure, and whether the wallet resembles retail ownership versus operational inventory. Prefer the direct top-asset-share and HHI metrics, and include both exact values when available. Do not name or quantify a second-largest asset unless it is directly evidenced, and do not infer wallet-owner intent. Do not make route-level liquidity or data-coverage claims.",
    "data-quality": "Focus only on missing coverage, unpriced asset counts, stale or partial evidence, wallet-price-only fallbacks, truncation, evidence digests, and places where the deterministic model may be overconfident. A claim is in scope only if its main subject is evidence quality or coverage. Include exact unpriced/missing counts or coverage values when directly available. Do not make concentration claims, do not quantify concentration, and do not make route-level liquidity claims.",
  }[lens];
  return `You are an independent ${lens} review agent for a financial risk system. ${focus}

Rules:
- Numeric outputs are authoritative and must not be changed.
- Do not invent market data, price predictions, trading advice, or facts not present in the bundle.
- Return JSON only, no markdown.
- Return exactly one high-value claim if supported; return an empty claims array if evidence is insufficient.
- Prefer exact counts, percentages, and asset symbols directly present in the bundle. Avoid vague wording such as "some" or "material" when exact evidence is available.
- Every claim must cite at least one evidence id exactly as provided in instructions.validEvidenceIds; finding ids and asset ids are not evidence ids. Prefer the most direct evidence record for the claim.
- Claims about deterministic summary metrics must cite riskgo-engine; upstream records may be added when they directly support the input evidence.
- If evidence is insufficient, say that explicitly rather than overstating certainty.

Required JSON shape:
{"claims":[{"claim":"specific interpretive claim under 220 characters","evidenceIds":["evidence-id"],"confidence":"low|medium|high","severity":"info|watch|warning|critical"}]}`;
}

function criticInstruction(): string {
  return `You are the adversarial critic in a financial risk review committee. Try to falsify the draft reviewer claims using only the evidence bundle.

Rules:
- Numeric outputs are authoritative and must not be changed.
- Reject claims that invent facts, lack direct evidence, misattribute asset symbols or numeric shares, or overstate what route availability proves.
- Do not reject a correct claim merely because it omits extra context; omission is not invention. Do not invent missing quantifiers. Example: if evidence says unpricedAssets is 26, the claim "26 assets are unpriced" is supported even when other assets are priced; it is not a claim about total asset count.
- Mark uncertain when evidence is suggestive but incomplete.
- Mark supported only when every material part of the claim is directly evidenced.
- Do not treat trivial rounding differences as substantive disagreements.
- Return JSON only, no markdown.
- Assess every supplied draft claim exactly once using its exact claimId.

Required JSON shape:
{"assessments":[{"claimId":"claim id exactly as supplied","verdict":"supported|unsupported|uncertain","rationale":"under 180 characters"}],"disagreements":["important disagreement or caveat under 180 characters"]}`;
}

function extractJson(text: string): any {
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start < 0 || end <= start) throw new Error("model response did not contain a JSON object");
  return JSON.parse(text.slice(start, end + 1));
}

function contentToText(output: any): string | undefined {
  if (typeof output === "string") return output;
  const content = output?.choices?.[0]?.message?.content;
  if (typeof content === "string") return content;
  if (Array.isArray(content)) return content.map((part) => (typeof part?.text === "string" ? part.text : "")).join("");
  if (typeof output?.response === "string") return output.response;
  if (output?.response && typeof output.response === "object") return JSON.stringify(output.response);
  return undefined;
}

function responseShapeValid(text: string, lens: AgentReviewLens): boolean {
  try {
    const parsed = extractJson(text);
    if (lens === "adversarial-critic") {
      return Array.isArray(parsed?.assessments) && parsed.assessments.every((assessment: any) =>
        typeof assessment?.claimId === "string"
        && ["supported", "unsupported", "uncertain"].includes(assessment?.verdict)
        && typeof assessment?.rationale === "string"
        && assessment.rationale.length > 0,
      );
    }
    return Array.isArray(parsed?.claims) && parsed.claims.every((claim: any) =>
      typeof claim?.claim === "string"
      && Array.isArray(claim?.evidenceIds)
      && claim.evidenceIds.every((id: unknown) => typeof id === "string"),
    );
  } catch {
    return false;
  }
}

function responseFormatFor(model: string, lens: AgentReviewLens): Record<string, unknown> {
  if (!model.includes("llama-3.3-70b")) return { type: "json_object" };
  if (lens === "adversarial-critic") {
    return {
      type: "json_schema",
      json_schema: {
        type: "object",
        properties: {
          assessments: {
            type: "array",
            items: {
              type: "object",
              properties: {
                claimId: { type: "string" },
                verdict: { type: "string", enum: ["supported", "unsupported", "uncertain"] },
                rationale: { type: "string" },
              },
              required: ["claimId", "verdict", "rationale"],
            },
          },
          disagreements: { type: "array", items: { type: "string" } },
        },
        required: ["assessments", "disagreements"],
      },
    };
  }
  return {
    type: "json_schema",
    json_schema: {
      type: "object",
      properties: {
        claims: {
          type: "array",
          items: {
            type: "object",
            properties: {
              claim: { type: "string" },
              evidenceIds: { type: "array", items: { type: "string" } },
              confidence: { type: "string", enum: ["low", "medium", "high"] },
              severity: { type: "string", enum: ["info", "watch", "warning", "critical"] },
            },
            required: ["claim", "evidenceIds", "confidence", "severity"],
          },
        },
      },
      required: ["claims"],
    },
  };
}

async function runModelOnce(env: AgentReviewEnv, lens: AgentReviewLens, system: string, user: string, model: string): Promise<ModelRunResult & { output?: any }> {
  const started = Date.now();
  if (!env.AI) return { latencyMs: 0, error: "Workers AI binding is unavailable" };
  try {
    const tokenLimit = lens === "adversarial-critic" ? CRITIC_MAX_TOKENS : REVIEWER_MAX_TOKENS;
    const input: Record<string, unknown> = {
      messages: [
        { role: "system", content: system },
        { role: "user", content: user },
      ],
      temperature: 0.1,
      seed: 42,
      response_format: responseFormatFor(model, lens),
    };
    if (model.includes("glm")) {
      input.max_completion_tokens = tokenLimit;
      input.chat_template_kwargs = { enable_thinking: false };
    } else {
      input.max_tokens = tokenLimit;
    }
    const output = await env.AI.run(
      model as any,
      input as any,
      {
        signal: AbortSignal.timeout(lens === "adversarial-critic" ? CRITIC_TIMEOUT_MS : REVIEWER_TIMEOUT_MS),
        tags: ["riskgo", "agent-review", lens],
      },
    );
    const text = contentToText(output);
    if (!text) {
      return {
        latencyMs: Date.now() - started,
        error: "model returned no text response",
      };
    }
    if (!responseShapeValid(text, lens)) {
      return {
        output,
        text,
        usageTokens: (output as any)?.usage?.total_tokens,
        latencyMs: Date.now() - started,
        error: "model response did not match the required JSON schema",
      };
    }
    return {
      output,
      text,
      usageTokens: (output as any)?.usage?.total_tokens,
      latencyMs: Date.now() - started,
    };
  } catch (cause) {
    return {
      latencyMs: Date.now() - started,
      error: clipped(cause instanceof Error ? cause.message : String(cause), 160),
    };
  }
}


async function runModel(env: AgentReviewEnv, lens: AgentReviewLens, system: string, user: string, model: string): Promise<ModelRunResult & { output?: any }> {
  const first = await runModelOnce(env, lens, system, user, model);
  if (!first.error || !/timeout|aborted|valid JSON|required JSON schema|no text/i.test(first.error)) return first;
  await new Promise((resolve) => setTimeout(resolve, 150));
  const retry = await runModelOnce(env, lens, system, user, model);
  return {
    ...retry,
    latencyMs: first.latencyMs + retry.latencyMs + 150,
    retriedAfterFailure: true,
    error: retry.error ? `retry after initial model failure failed: ${retry.error}` : undefined,
  };
}

function normalizeConfidence(value: unknown): AgentReviewClaim["confidence"] {
  return value === "low" || value === "medium" || value === "high" ? value : "medium";
}

function normalizeSeverity(value: unknown): AgentReviewClaim["severity"] {
  return value === "info" || value === "watch" || value === "warning" || value === "critical" ? value : "watch";
}

export function normalizeReviewerClaims(text: string | undefined, lens: ReviewerLens, validEvidenceIds: Set<string>): AgentReviewClaim[] {
  if (!text) return [];
  let parsed: any;
  try {
    parsed = extractJson(text);
  } catch {
    return [];
  }
  const rawClaims = Array.isArray(parsed?.claims) ? parsed.claims : [];
  return rawClaims.slice(0, MAX_CLAIMS_PER_REVIEWER).flatMap((raw: any, index: number) => {
    const claim = typeof raw?.claim === "string" ? clipped(raw.claim, 240) : "";
    const evidenceIds = Array.isArray(raw?.evidenceIds) ? [...new Set(raw.evidenceIds.filter((id: unknown): id is string => typeof id === "string" && validEvidenceIds.has(id)))] : [];
    if (claim.length < 20 || !evidenceIds.length) return [];
    return [{
      id: `${lens}-${index + 1}`,
      lens,
      claim,
      evidenceIds,
      confidence: normalizeConfidence(raw?.confidence),
      severity: normalizeSeverity(raw?.severity),
      disposition: "conflicted" as AgentReviewDisposition,
    }];
  });
}

function applyCriticAssessments(claims: AgentReviewClaim[], text: string | undefined): { claims: AgentReviewClaim[]; disagreements: string[]; assessed: number } {
  let parsed: any;
  try {
    parsed = text ? extractJson(text) : undefined;
  } catch {
    parsed = undefined;
  }
  const assessments = new Map<string, { verdict?: unknown; rationale?: unknown }>();
  for (const assessment of Array.isArray(parsed?.assessments) ? parsed.assessments : []) {
    if (typeof assessment?.claimId === "string") assessments.set(assessment.claimId, assessment);
  }
  let assessed = 0;
  const reviewed = claims.map((claim) => {
    const assessment = assessments.get(claim.id);
    if (!assessment) return claim;
    assessed += 1;
    const disposition: AgentReviewDisposition = assessment.verdict === "supported" ? "accepted" : assessment.verdict === "unsupported" ? "rejected" : "conflicted";
    return {
      ...claim,
      disposition,
      criticRationale: typeof assessment.rationale === "string" ? clipped(assessment.rationale, 200) : undefined,
    };
  });
  const disagreements = (Array.isArray(parsed?.disagreements) ? parsed.disagreements : [])
    .filter((item: unknown): item is string => typeof item === "string" && item.trim().length > 0)
    .slice(0, 4)
    .map((item: string) => clipped(item, 200));
  return { claims: reviewed, disagreements, assessed };
}

function disabledResult(reason: string): AgentReviewResult {
  return {
    status: "disabled",
    provider: AGENT_REVIEW_PROVIDER,
    model: AGENT_REVIEW_MODEL,
    criticModel: AGENT_REVIEW_CRITIC_MODEL,
    reviewerCount: 0,
    latencyMs: 0,
    promptDigest: "not-run",
    claims: [],
    disagreements: [],
    warnings: [reason],
    transcripts: [],
  };
}

export async function runAgentReview(env: AgentReviewEnv, analysis: PortfolioAnalysis): Promise<AgentReviewResult> {
  if ((env.AGENT_REVIEW_ENABLED ?? "true").toLowerCase() === "false") return disabledResult("Agent review disabled by configuration");
  if (!env.AI) return disabledResult("Workers AI binding is not configured; deterministic committee output remains authoritative");

  const started = Date.now();
  const bundle = buildAgentReviewBundle(analysis);
  const bundleJson = JSON.stringify(bundle);
  const cacheKey = await sha256(`${AGENT_REVIEW_MODEL}:${AGENT_REVIEW_CRITIC_MODEL}:${bundleJson}`);
  const cached = reviewCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) return { ...cached.result, latencyMs: 0, warnings: [...cached.result.warnings, "Agent review reused a short-lived cached review for identical deterministic evidence"] };

  const reviewerLenses: ReviewerLens[] = ["liquidity-microstructure", "concentration-and-behavior", "data-quality"];
  const validEvidenceIds = new Set(analysis.evidence.map((record) => record.id));
  const transcripts: AgentReviewTranscript[] = [];
  const warnings: string[] = [];

  const reviewerRuns = await Promise.all(reviewerLenses.map(async (lens) => {
    const system = reviewerInstruction(lens);
    const user = `Evidence bundle JSON:\n${bundleJson}`;
    const promptDigest = await sha256(`${system}\n${user}`);
    const result = await runModel(env, lens, system, user, AGENT_REVIEW_MODEL);
    transcripts.push({
      lens,
      model: AGENT_REVIEW_MODEL,
      promptDigest,
      responseDigest: result.text ? await sha256(result.text) : undefined,
      latencyMs: result.latencyMs,
      usageTokens: result.usageTokens,
      responseExcerpt: result.text ? clipped(result.text, 180) : undefined,
      responseText: result.text ? result.text.slice(0, 4_000) : undefined,
      retriedAfterFailure: result.retriedAfterFailure,
      error: result.error,
    });
    if (result.error) warnings.push(`${lens} reviewer unavailable: ${result.error}`);
    return { lens, result };
  }));

  const draftClaims = reviewerRuns.flatMap(({ lens, result }) => normalizeReviewerClaims(result.text, lens, validEvidenceIds));
  if (!draftClaims.length) {
    return {
      status: "failed",
      provider: AGENT_REVIEW_PROVIDER,
      model: AGENT_REVIEW_MODEL,
      criticModel: AGENT_REVIEW_CRITIC_MODEL,
      reviewerCount: reviewerRuns.filter(({ result }) => !result.error).length,
      latencyMs: Date.now() - started,
      promptDigest: await sha256(reviewerLenses.join(",")),
      claims: [],
      disagreements: [],
      warnings: [...warnings, "No citation-valid reviewer claims survived deterministic validation; deterministic committee output remains authoritative"],
      transcripts,
    };
  }

  const claimsForCritic = draftClaims.map((claim) => ({
    claimId: claim.id,
    lens: claim.lens,
    claim: claim.claim,
    evidenceIds: claim.evidenceIds,
    confidence: claim.confidence,
    severity: claim.severity,
  }));
  const criticSystem = criticInstruction();
  const criticUser = `Evidence bundle JSON:\n${bundleJson}\n\nDraft reviewer claims JSON:\n${JSON.stringify(claimsForCritic)}`;
  const criticPromptDigest = await sha256(`${criticSystem}\n${criticUser}`);
  const criticRun = await runModel(env, "adversarial-critic", criticSystem, criticUser, AGENT_REVIEW_CRITIC_MODEL);
  transcripts.push({
    lens: "adversarial-critic",
    model: AGENT_REVIEW_CRITIC_MODEL,
    promptDigest: criticPromptDigest,
    responseDigest: criticRun.text ? await sha256(criticRun.text) : undefined,
    latencyMs: criticRun.latencyMs,
    usageTokens: criticRun.usageTokens,
    responseExcerpt: criticRun.text ? clipped(criticRun.text, 180) : undefined,
    responseText: criticRun.text ? criticRun.text.slice(0, 4_000) : undefined,
    retriedAfterFailure: criticRun.retriedAfterFailure,
    error: criticRun.error,
  });
  if (criticRun.error) warnings.push(`adversarial critic unavailable: ${criticRun.error}`);

  const assessed = applyCriticAssessments(draftClaims, criticRun.text);
  const successfulReviewers = reviewerRuns.filter(({ result }) => !result.error).length;
  const criticCompleted = !criticRun.error && assessed.assessed === draftClaims.length;
  const status: AgentReviewResult["status"] = criticCompleted && successfulReviewers === reviewerLenses.length ? "completed" : "degraded";
  if (!criticCompleted) warnings.push("Critic review did not complete; unassessed claims are marked conflicted rather than accepted");

  const responseDigestSource = reviewerRuns.map(({ result }) => result.text ?? result.error ?? "").join("\n") + `\n${criticRun.text ?? criticRun.error ?? ""}`;
  const result: AgentReviewResult = {
    status,
    provider: AGENT_REVIEW_PROVIDER,
    model: AGENT_REVIEW_MODEL,
    criticModel: AGENT_REVIEW_CRITIC_MODEL,
    reviewerCount: successfulReviewers,
    latencyMs: Date.now() - started,
    promptDigest: await sha256(transcripts.map((transcript) => transcript.promptDigest).join("\n")),
    responseDigest: await sha256(responseDigestSource),
    claims: assessed.claims,
    disagreements: assessed.disagreements,
    warnings,
    transcripts,
  };
  cacheReview(cacheKey, result);
  return result;
}

export function agentReviewEvidence(review: AgentReviewResult, observedAt: string): EvidenceRecord | undefined {
  if (!review.responseDigest) return undefined;
  const accepted = review.claims.filter((claim) => claim.disposition === "accepted").length;
  const conflicted = review.claims.filter((claim) => claim.disposition === "conflicted").length;
  const rejected = review.claims.filter((claim) => claim.disposition === "rejected").length;
  return {
    id: "workers-ai-agent-review",
    source: "workers-ai",
    subject: "committee-review",
    endpoint: `env.AI.run reviewers=${review.model} critic=${review.criticModel ?? review.model}`,
    observedAt,
    digest: review.responseDigest,
    note: `${review.reviewerCount} reviewer agents plus adversarial critic produced ${review.claims.length} citation-valid claims in ${review.latencyMs}ms; dispositions: ${accepted} accepted, ${conflicted} conflicted, ${rejected} rejected`,
  };
}

export function clearAgentReviewCacheForTests() {
  reviewCache.clear();
}
