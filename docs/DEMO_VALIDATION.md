# Demo video validation

Date: 2026-12-11.

## Artifact

- Video: `docs/demo/riskgo-demo.mp4`
- Narration: `docs/demo/narration.txt`
- Production app shown: https://riskgo.calpa.workers.dev
- Wallet shown: `4kg8oh3jdNtn7j2wcS7TrUua31AgbLzDVkBZgTAe44aF`

## Technical checks

Measured with `ffprobe`/`ffmpeg` on the committed artifact:

- duration: 169.04 seconds (2:49.04), below the 3-minute limit
- video: 1280×720 H.264
- audio: AAC mono, 44.1 kHz
- mean volume: -15.5 dB
- max volume: -1.5 dB
- size: 7,060,429 bytes
- SHA-256: `bd51d4c1f918d36d7d1262238fcc9c1a7d4c7c3e32105772ce902589ee2b7bbb`

## Frame review

Sampled frames at landing, scan setup, scan loading, summary, grouping, asset drill-down, stress test, Workers AI review, evidence registry, and closing sections.

Observed:

- CoinGecko attribution is visible on the landing page and closing card.
- Solana wallet scanning is explicit.
- The scan shown is a real production response, not a fixture.
- Stress sliders visibly change to 50% market drawdown, 75% liquidity contraction, and 5% stablecoin depeg.
- Workers AI review panel is visible with reviewer count, latency, token usage, evidence citations, and critic disposition.
- Evidence registry includes CoinGecko, Jupiter, deterministic engine, and Workers AI review records.
- Closing card includes the production URL and attribution/disclaimer.

Browser-side pacing is used only to keep the scan-loading state visible long enough for narration. The scan response itself comes from production.

## Rubric check

- Fits within 3 minutes: yes
- Judge sees evidence-backed analysis: yes
- CoinGecko usage is explicit: yes
- Solana usage is explicit: yes
- Backup demo asset exists: yes, committed in the public repository

## Human-review limitation

No separate human reviewer unfamiliar with the implementation has yet watched the final cut. That cannot be honestly marked complete by automation. The artifact is technically valid and ready for owner review; if the owner or another viewer cannot explain the product after one watch, issue #14 should be reopened or the video should be re-cut.
