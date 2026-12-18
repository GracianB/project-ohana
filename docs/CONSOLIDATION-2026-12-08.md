# OHANA — Current verification baseline (2026-12-08)

Source baseline: [4865eb8](https://github.com/GracianB/project-ohana/commit/4865eb8760bd33e4a1e7049902a422d0f84ece0f) (December 3). The runtime cache is ohana-802. This review does not certify local unpushed changes or a new release.

## Current vs historical scope

- 12 active heroes, 5 forms each (60); 10 campaign rooms/seals, plus the additional underwater chapter. Roster count is not campaign seal count. See PROGRESS.md, V801-VALIDATION.json and the release gate.
- V800 local evidence: 2,019 Node tests, native Michi journey, 100 memories, three family echoes, boss and seal, reload, four touch viewports and candidate two-authenticated-player adventure/versus checks. Explicit placement fixtures were used for some secret interactions.
- V801 local evidence: Atlas selection for Nácar and IA, fifteen forms rendered, five pearls, four growth transitions, Anemone defeat and reload. V802 records aquarium/ocean round trip, same-session Michi form restoration and 42 targeted tests plus release gate.
- Kilo's locked historic design remains a compatibility reference. Later user-authorized changes and Claro traversal work supersede historic claims of absolute closure. Preserve hero IDs, save IDs, controls and approved behavior; no blanket redesign or rebalance.
- V623 campaign completion and V635 online handoff are historical evidence, not full acceptance of V802. Keep the records intact.

## Verified CI on baseline
- [OHANA CI](https://github.com/GracianB/project-ohana/actions/runs/47017505838): Node tests succeeded.
- [Pages](https://github.com/GracianB/project-ohana/actions/runs/47017505865): unit/progression tests, release asset/cache gate and deployment succeeded.
- Neither inspected workflow run proves a fresh browser campaign, visual approval, physical controller or cross-device public multiplayer session.
- Direct site retrieval and git clone were blocked in the review environment; no new local game/browser run is claimed.

## Multiplayer source of truth
The original repository includes current co-op implementation, Netlify Functions and Pages-to-Netlify routing. The independent multiplayer repository's last retrieved commit was [ba313b2](https://github.com/GracianB/project-ohana-multiplayer/commit/ba313b2b33ca5ab59cf10e6a948b14559cc8dbd7) (October 7). The actual Netlify deployment repository/branch/SHA must be checked in the host dashboard before merging or replacing either repository. Do not copy the older engine over the current one. No billing changes.

## Release acceptance queue
| Priority | Check | Evidence needed |
| --- | --- | --- |
| P0 | Current deployment | Match public critical bytes against checked-out SHA using diagnose:deploy; unknown HTML differences must fail |
| P0 | Real two-device co-op | Invite, join, distinct heroes including new roster, Adventure and Versus, reconnect, reload, room travel, host authority, final victory; log both clients and host SHA |
| P0 | Full current campaign | Clean save, all ten seals, Quimera, credits, return and reload; no injected progression |
| P1 | New underwater chapter | Enter/exit aquarium, form restoration, reload, keyboard/touch, repeat reward protection |
| P1 | Mobile and accessibility | 320x568, 390x844, landscape, reduced motion, keyboard focus, physical gamepad |
| P1 | Visual/UX | Welcome, Atlas, all 60 forms, readable attack cues, stable HUD, representative room captures; human difficulty/fun acceptance separate |
| P1 | Offline upgrade | Existing V802 save and fresh visit; cache revision, load failure and retry |
| P2 | Branch inventory | Identify merged/unmerged and protected branches; retain unique work until reviewed |

## Local commands
```bash
npm ci
npx playwright install chromium
npm test
npm run release:check
npm run test:browser
npm run test:visual
npm run test:browser:campaign
npm run test:browser:multiplayer
npm run test:browser:coop-campaign
npm run test:browser:versus-match
npm run test:browser:startup
npm run diagnose:deploy
npm run diagnose:deploy -- https://project-ohana-multiplayer.netlify.app/
```
Run specialized V800–V802 tests listed in their records and inspect prerequisites before running later dependent browser suites. Capture exit codes, SHA, browser version, viewport, screenshots, and separate fixtures from earned progression. Do not equate historic reports with a new run.

## Decisions
Review branch only: no main merge, publishing, balancing, migration, branch deletion or remote configuration change. Historical documents remain evidence. The deployment diagnostic is tightened so an unverified HTML mismatch returns a nonzero exit code.
