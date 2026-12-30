# OPERATION HOME · V803 candidate

Date: 2026-12-08. Base: 4865eb8760bd33e4a1e7049902a422d0f84ece0f (ohana-802). This is a review candidate, not an accepted or deployed V803. PR #504 is independent; do not merge either candidate until its checks and any combined cache/documentation changes have been reviewed.

## Observed failures on the preceding PR

| Workflow | Evidence | Finding |
|---|---|---|
| Quality | [47943915925](https://github.com/GracianB/project-ohana/actions/runs/47943915925) | V500 mobile constellation overlap |
| V500 | [47943915870](https://github.com/GracianB/project-ohana/actions/runs/47943915870) | Stitcho / Chispín overlap |
| V501 | [47943915981](https://github.com/GracianB/project-ohana/actions/runs/47943915981) | Dragon lesson says singular brasero; old test expected plural braseros |
| V650 | [47943915939](https://github.com/GracianB/project-ohana/actions/runs/47943915939) | Michi pilot stalled at x=5540, two lamps, evolution 2; no seal |

The last failure is consistent with the V800 court-maze passage becoming walkThrough. The legacy pilot pressed E at a walking entrance; the runtime intentionally excludes walkThrough paths from nearestSanctuaryPassage. The newer continuous campaign already handles the bridge and real walking. This candidate ports that behavior into the focused pilot and records repeated stalled samples; no player position, HP, XP, seal or reward grants are added. The full route still needs execution.

## Candidate implementation

- Keep desktop orbit; use an ordered three-column layout and portrait for narrow viewports, preserving all twelve voices, DOM order, focus and persisted memory. No hero art or story is changed.
- Bump index and service-worker cache to ohana-803 and refresh Git-blob revisions for ending.css and index.html. Existing V802 cache is not overwritten during candidate installation.
- Preserve the Dragon story's fire lesson while accepting singular/plural wording. Strengthen constellation tests to require actual clicks and 44px width/height.
- Introduce HOME orchestration with independent lanes, explicit dependency failures, bounded task durations and JSON evidence. No arbitrary shell evaluation or remote multiplayer sessions.
- Introduce a 12×5×6 production renderer fixture audit; distinguish render calls from animation-quality or earned-form approval.
- Respect CHROMIUM_BIN in targeted browser scripts and use the lockfile in Node 24 CI.
- Preserve all historical quality workflows; new lanes supplement them, not replace failures.

## Reproduce

Install locked dependencies and browser:
```bash
npm ci
npx playwright install chromium
node tools/home-quality.mjs --list
node tools/home-quality.mjs core
node tools/home-quality.mjs entry
node tools/home-quality.mjs art
node tools/home-quality.mjs worlds
node tools/home-quality.mjs campaign
node tools/home-quality.mjs together
```
Run each lane in a separate clean checkout if parallel; browser scripts may use common output paths. The collection task depends on an earned boss save from the same lane. Reports are written to test-results/home/reports. Missing, timed-out, failed or blocked tasks cannot produce a green lane. A running report is not a pass. Local together checks are not a physical two-device Netlify match.

## Evidence obtained in review

- GitHub PR #504's Node workflow passed; the four browser workflows above failed.
- New orchestration source and test files copied into a temporary local Node 22 environment matched the repository Git blob hashes (4c9d3671674a30aeadce5f825f22d8f81c39971e and 4039da44c64d5c84e14abf50b63301ad67855710). All five isolated unit tests passed.
- A minimal HTML/CSS constellation fixture in real Chromium had no overlap or sub-44px targets with the candidate rules at 1440×1000, 390×844, 320×568, 844×390, 900×600 and 901×600. This fixture is not a full runtime browser check or human art approval.
- Full repository clone failed due to DNS resolution in the review environment. No claim is made of a fresh local campaign, deployed V803, public transport, physical gamepad or 360 successful renders. Those require the actual CI/browser runs.

## Branch inventory (read-only)

480 distinct branch names were retrieved across all result pages during this review, including the two review branches. Selected comparisons against main:

| Branch | Ahead | Behind | Decision |
|---|---:|---:|---|
| codex/ohana-netlify-published | 0 | 123 | Historical ancestor; retain until host binding checked |
| codex/michi-800 | 1 | 14 | Review unique commit, no merge |
| codex/nacar-ia-801 | 1 | 13 | Review unique commit, no merge |
| codex/nacar-acuario | 2 | 12 | Review unique commits, no merge |
| codex/nacar-pecio | 24 | 11 | Diverged; high priority for independent diff review, no blanket merge |

Ahead does not prove that the patch is absent from main (squash/cherry-pick possible). No branches have been removed. The separate project-ohana-multiplayer repo has older main history; verify actual Netlify repo/branch/deployed SHA before any migration.

## Release gates still required

1. Inspect both candidate diffs; run all legacy and HOME checks. Treat stale assertions as hypotheses until actual runtime behavior has been verified.
2. Run clean campaign from baby through ten earned seals and Quimera; reload and check ending. Verify optional underwater chapter and duplicate-reward protection independently.
3. Review actual visual artifacts, keyboard/touch on mobile and desktop, reduced motion and physical controller. Automated renderer calls do not certify beauty, animation quality or fun.
4. Match published bytes and cache revisions to the release SHA (strict diagnosis in PR #504); verify existing V802 saves survive a real offline upgrade.
5. On two real devices, verify invite, reconnect, distinct characters including Nácar/IA, Adventure and Versus; no billing or production host configuration changes.
6. Only after evidence is collected, decide merge order and refresh the current release record. Never label this candidate V1 fully accepted based on a green Node check alone.
