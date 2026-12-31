# V638 REBORN · Observatorio del eclipse

An independent candidate based on HOME PR #517, not a downgrade of the cache version or a production release.

- 26 authored phase/attack pairs and 3 phase specials, from the production Quimera tables.
- Rehearsal uses the same boss update, warning rendering, projectiles, collision and fairness director. The player avatar has simplified training movement; no claim of full hero physics or a real campaign victory.
- One selected attack per run, including residual projectiles. No reinforcements, loot, unlocks, health changes in the campaign or network access.
- Session-only results, no persistent writes. Keyboard and touch movement, pause, restart, next pattern and reduced motion.
- CI tests cover all 29 patterns, deterministic reduced motion, actual damage, range, completion and separate sessions; browser tests cover three viewport sizes and storage isolation.

Release gate: candidate runtime fingerprints must be updated atomically. No change to public release version. CI and screenshots must pass before integration. No publication or merge performed by this branch.

Second pass: deterministic input-only replay and exact impact/phase timeline. A replay cannot increase mastery or alter the campaign. Browser acceptance found a global Escape-handler collision; the observatory now owns its own dismissal. The replay contract includes all 29 scenarios, including reduced-motion playback, and rejects malformed tapes.

Third pass: six narrative circuits (four phase circuits, the three specials and a 29-stage marathon), deterministic per-round seeds, explicit next-round confirmation, live-only round accounting, no replay inflation, no speed pressure, and three session-only mastery grades. The full marathon is exercised in the unit suite, while browser acceptance covers an actual complete three-round phase circuit.

Fourth pass: tick-exact spatial path, event timeline, frame seek (including backwards reconstruction), impact navigation and movement metrics. Review is isolated from live scoring. Compact screens now use a closer camera and retain a boss direction cue when it is off-screen. Replay validation rejects sparse tapes.

Fifth pass: gamepad movement, jump and pause with a neutral rearm on connection/resume, suppression of Atlas menu navigation during active simulation, and a synthetic Gamepad API browser contract proving actual movement and pause/resume. Physical hardware remains untested.

Sixth pass: bounded deterministic demonstration search over authored movement policies. Every displayed result is replayed through the real isolated simulation; if no clean route is found, the best observed hit count is shown honestly. Demonstrations neither count toward mastery nor overwrite the player's tape. Search is sliced across animation frames and cancelled on close, mode change or restart.

Seventh pass: special-movement timing candidates and a hard clean-demonstration gate across the baseline and three alternate seeds. The gate must actually pass before claiming universal clean coverage; no physics, warnings, hitboxes or damage limits are modified to satisfy it.

Eighth pass: four selectable practice seeds and a 116-cell session-only mastery ledger. The ledger keeps each pattern/seed pair's last and best actual attempt, and distinguishes circuit scores and demonstrations from free-practice records. Some attacks are seed-independent; 116 is the count of verified combinations, not 116 distinct mechanics.

## Battle laboratory

Independent full four-phase encounter, with the original 2800-HP boss, production attack bags, specials, damage director, reinforcements, star pickups, three prisms and one-way arena platforms. The laboratory uses a bounded directional training pulse, simplified avatar locomotion and three lab-only health/damage profiles. It skips only the noninteractive introductory cinema. No claim of full hero abilities or an earned campaign victory. Actual health, defeat, victory, per-phase damage, accuracy, prism/star/echo counters and replay tapes are local to the modal. The full-battle test uses only held inputs; fixture-only prism geometry tests are explicitly separate. Browser captures cover three viewports and all four phases. No deployment until acceptance.

Temporal lab: bounded review reconstruction, exact pre-impact navigation and alternate attempts forked from an unfinished frame. Original full-attempt tape is retained separately; alternative runs do not overwrite it. Explicit abort returns to preparation without recording a defeat. Tests exercise original-tape immutability and input-only prism/star collection. Initial test failure was an incorrectly placed out-of-range fixture: the original starting avatar overlapped the real pulse rectangle. Corrected by moving out of the rectangle through ordinary inputs, not by weakening the combat rule.

Visual audit of the actual first Chromium captures exposed left-anchored native dialogs and a tiny rectangular avatar. The centered modal, compact camera, full-arena tactical map, actual production prism navigation, and 60 canonical cosmetic family projections address this while explicitly preserving the 32×48 laboratory hitbox. The 60-art contact sheet verifies distinct nonempty renderings. Browser acceptance also attempts an earned defeat and real temporal UI branch. Alternate debriefs compare results against the preserved original attempt; no campaign state is affected.

Adaptive study bridge: accepted impact events are grouped by actual damage source and phase, ranked by received damage and mapped to an exact authored rehearsal only when the production attack catalog matches. Reinforcement damage stays arena coaching, not a fictional pattern. The recommended drill opens as the top native dialog while the completed battle report remains underneath, with the same seed. Closing the drill returns to the preserved battle and temporal review. Browser acceptance exercises this round trip through real controls and an earned defeat.

Temporal browser diagnostic: the first implementation correctly re-entered the lethal final hit, so the subsequent abort button was disabled because the alternate attempt had already ended. Acceptance now reviews the lethal frame, then forks the first impact (full health) and verifies an active alternate attempt before aborting. No immunity or collision relaxation was introduced.
