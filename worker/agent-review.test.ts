import { beforeEach, describe, expect, it } from "vitest";
import { buildAgentReviewBundle, clearAgentReviewCacheForTests, normalizeReviewerClaims, runAgentReview } from "./agent-review";
import { demoAnalysis } from "./demo";

function chatJson(payload: unknown) {
  return {
    choices: [{ message: { content: JSON.stringify(payload) } }],
    usage: { total_tokens: 128 },
  };
}

function fakeAi(handler: (system: string) => unknown) {
  return {
    async run(_model: string, input: any) {
      const system = input.messages.find((message: any) => message.role === "system")?.content ?? "";
      return chatJson(handler(system));
    },
  };
}

describe("agent review validation", () => {
  beforeEach(() => clearAgentReviewCacheForTests());

  it("keeps only claims with valid evidence citations", () => {
    const valid = new Set(["coingecko-token-batch", "jupiter-execution-quotes"]);
    const claims = normalizeReviewerClaims(JSON.stringify({
      claims: [
        { claim: "Executable-route evidence is available for the largest verified positions.", evidenceIds: ["jupiter-execution-quotes"], confidence: "high", severity: "info" },
        { claim: "This claim cites invented evidence and must be rejected.", evidenceIds: ["invented-evidence"], confidence: "high", severity: "warning" },
        { claim: "Too short", evidenceIds: ["coingecko-token-batch"], confidence: "medium", severity: "watch" },
      ],
    }), "liquidity-microstructure", valid);

    expect(claims).toHaveLength(1);
    expect(claims[0].evidenceIds).toEqual(["jupiter-execution-quotes"]);
    expect(claims[0].disposition).toBe("conflicted");
  });

  it("bounds the evidence bundle sent to the model", () => {
    const bundle = buildAgentReviewBundle(demoAnalysis());
    const serialized = JSON.stringify(bundle);
    expect(serialized.length).toBeLessThan(4_000);
    expect(bundle.topAssets.length).toBeLessThanOrEqual(6);
    expect(bundle.instructions.validEvidenceIds.length).toBeGreaterThan(0);
  });

  it("runs reviewer agents and an adversarial critic with deterministic citation validation", async () => {
    const analysis = demoAnalysis();
    const env = {
      AI: fakeAi((system) => {
        if (system.includes("adversarial critic")) {
          return {
            assessments: [
              { claimId: "liquidity-microstructure-1", verdict: "supported", rationale: "Direct executable-route evidence supports the limited claim." },
              { claimId: "concentration-and-behavior-1", verdict: "unsupported", rationale: "The claim overstates ownership behavior not present in evidence." },
              { claimId: "data-quality-1", verdict: "uncertain", rationale: "Coverage concern is plausible but incomplete." },
            ],
            disagreements: ["Route availability is time-varying evidence, not a guarantee of future liquidity."],
          };
        }
        const lens = system.includes("liquidity-microstructure") ? "liquidity-microstructure" : system.includes("concentration-and-behavior") ? "concentration-and-behavior" : "data-quality";
        return {
          claims: [{
            claim: `${lens} interpretation is bounded by the supplied deterministic evidence bundle.`,
            evidenceIds: [lens === "liquidity-microstructure" ? "demo-cg" : "demo-risk"],
            confidence: "medium",
            severity: "watch",
          }],
        };
      }) as any,
    };

    const review = await runAgentReview(env, analysis);
    expect(review.status).toBe("completed");
    expect(review.reviewerCount).toBe(3);
    expect(review.transcripts).toHaveLength(4);
    expect(review.claims).toHaveLength(3);
    expect(review.claims.map((claim) => claim.disposition).sort()).toEqual(["accepted", "conflicted", "rejected"]);
    expect(review.disagreements[0]).toContain("time-varying");
    expect(review.claims.every((claim) => claim.evidenceIds.length > 0)).toBe(true);
    expect(review.responseDigest).toBeTruthy();
    expect(review.transcripts.every((transcript) => transcript.responseText?.includes("claim") || transcript.responseText?.includes("assessments"))).toBe(true);
  });

  it("retries a reviewer once after a model timeout", async () => {
    let liquidityAttempts = 0;
    const env = {
      AI: {
        async run(_model: string, input: any) {
          const system = input.messages.find((message: any) => message.role === "system")?.content ?? "";
          if (system.includes("liquidity-microstructure")) {
            liquidityAttempts += 1;
            if (liquidityAttempts === 1) throw new Error("The operation was aborted due to timeout");
          }
          if (system.includes("adversarial critic")) {
            return chatJson({
              assessments: [
                { claimId: "liquidity-microstructure-1", verdict: "supported", rationale: "direct evidence" },
                { claimId: "concentration-and-behavior-1", verdict: "supported", rationale: "direct evidence" },
                { claimId: "data-quality-1", verdict: "supported", rationale: "direct evidence" },
              ],
              disagreements: [],
            });
          }
          return chatJson({ claims: [{ claim: "Liquidity evidence is bounded and directly cited.", evidenceIds: ["demo-cg"], confidence: "medium", severity: "watch" }] });
        },
      } as any,
    };

    const review = await runAgentReview(env, demoAnalysis());
    expect(liquidityAttempts).toBe(2);
    expect(review.status).toBe("completed");
    expect(review.transcripts.find((transcript) => transcript.lens === "liquidity-microstructure")?.retriedAfterFailure).toBe(true);
  });

  it("retries once when a model response has the wrong JSON schema", async () => {
    let criticAttempts = 0;
    const env = {
      AI: {
        async run(_model: string, input: any) {
          const system = input.messages.find((message: any) => message.role === "system")?.content ?? "";
          if (system.includes("adversarial critic")) {
            criticAttempts += 1;
            if (criticAttempts === 1) return { response: "{\"assessments\":[{\"claimId\":\"wrong-shape\"}],\"disagreements\":[]}" };
            return chatJson({
              assessments: [
                { claimId: "liquidity-microstructure-1", verdict: "supported", rationale: "direct evidence" },
                { claimId: "concentration-and-behavior-1", verdict: "supported", rationale: "direct evidence" },
                { claimId: "data-quality-1", verdict: "supported", rationale: "direct evidence" },
              ],
              disagreements: [],
            });
          }
          return chatJson({ claims: [{ claim: "Evidence quality is bounded and directly cited.", evidenceIds: ["demo-cg"], confidence: "medium", severity: "watch" }] });
        },
      } as any,
    };

    const review = await runAgentReview(env, demoAnalysis());
    expect(criticAttempts).toBe(2);
    expect(review.status).toBe("completed");
    expect(review.transcripts.find((transcript) => transcript.lens === "adversarial-critic")?.retriedAfterFailure).toBe(true);
  });

  it("fails closed without blocking deterministic analysis when all reviewers fail", async () => {
    const analysis = demoAnalysis();
    const env = {
      AI: {
        async run() {
          throw new Error("model unavailable");
        },
      } as any,
    };

    const review = await runAgentReview(env, analysis);
    expect(review.status).toBe("failed");
    expect(review.claims).toEqual([]);
    expect(review.warnings.join(" ")).toContain("deterministic committee output remains authoritative");
    expect(analysis.summary.riskScore).toBeGreaterThan(0);
  });

  it("reports disabled status when Workers AI is not bound", async () => {
    const review = await runAgentReview({}, demoAnalysis());
    expect(review.status).toBe("disabled");
    expect(review.claims).toEqual([]);
  });
});
