# Eigo DE Quest — Engine Baseline LOCK (2026-12-14)

## Purpose and authority
Director's order: Fix ONE architecture and named reference for every Eigo DE Quest engine. Stop creating alternative engine variants and proliferating branches just to test. This document **locks architectural choices**, not a fabricated claim of final QA pass.
Production remains `s005-fixed-195-stage-clean-test` and MUST NOT be changed or merged without Director's explicit permission. Existing approved Story, Graphics, Communication and Save data, S001–S004, and Audio are read-only.
This document is written on the **existing PR81 branch**, not a newly created branch.

## Engines / modules — exactly one owner for each responsibility

| Component | Single owner / scope | Baseline SHA and evidence | Acceptance status at lock | Release rule |
|---|---|---|---|---|
| Story runner | Certified audio-free V2 `runner.cjs` / existing `QuestV2.createRunner`; scenes, branching, progress | PR61 `c8ec26ecdc9a91961b2d9c7077a44928ad701299`; 2 CI workflows PASS | **Baseline locked, isolated QA complete for S005–S007; full production release still HOLD** | Do not edit runner while adding Stories |
| Monster Battle | Independent reusable `prototype/monster-engine/index.js`, one battle state owner; choose 3 distinct vocabulary words, monster stages; not a new battle engine per monster | PR81 candidate `0a7e4f9f64738662c72f85343cabcabdac0b2bb5`, shared contract CI PASS; current `prototype/monster-engine/mistfang/` implementation | **Implementation candidate; QA/real-device and complete transition still HOLD** | One battle API; Story connects through adapter, does not duplicate battle logic |
| Pico Support | ONE `prototype/pico-support/index.js` and `pico.css`, includes screen state and UI buttons; consumes facts supplied by Story/Battle | PR81 `0a7e4f9f64738662c72f85343cabcabdac0b2bb5`; standalone Chromium 1560/390 PASS, workflow 49147705120; earlier independently QA-approved embedded Pico in PR59 `a870dd1ddf49c4513cf5b438f73b879befa67a0f` remains historical benchmark | **Standalone baseline LOCK; new standalone build has NOT received independent QA sign-off** | Story normal 2 / expanded 4, Battle 3 buttons inline; hints 1→2→3→3; 108px/140px; no duplicates in other renderers |
| Communication Judge | `prototype/common-engine-v2-audiofree/judge.cjs` plus approved per-question rules; `minimal-judge.cjs` under PR75 is an experimental S008 connection, **not** a new universal certified engine | PR61 `c8ec26ecdc9a91961b2d9c7077a44928ad701299` for existing local judge; PR75 `c264d7e9b49c2e1ac21c300ba4b9f40021502bec` S008 candidate | **V2 reference exists; S008 new Judge integration HOLD** | Preserve ACCEPT/REJECT/UNKNOWN and approved data; no silent change to frozen story |
| Vocabulary Judge | Exact/normalized weather-word matching is owned by Monster Battle; existing V2 `vocabulary-battle.cjs` is the legacy comparison | PR61 reference, PR81 reusable battle candidate | **Implemented in candidate; independent QA pending** | Keep vocabulary judging separate from communication sentence judging |
| Speech / recognition | One speech-recognition adapter `speech-browser.cjs` / `QuestV2.createBrowserSpeech`, battle speech sessions use same browser recognizer; cancellation and stale results must not move the game | PR61 `c8ec26ecdc9a91961b2d9c7077a44928ad701299`, PR81 battle integration | **Automated mock/browser checks exist; real microphone/iPhone Safari unverified** | No new recognizers per Story, preserve stop/cancel/timeout behavior |
| Save & resume | `save.cjs`, `legacy-save.cjs` / existing V2 compatibility, durable Story checkpoints | PR61 `c8ec26ecdc9a91961b2d9c7077a44928ad701299`; 247 cursor checks documented in Issue58 | **V2 baseline reference, broader independent release gate HOLD; new Mistfang currently session-only/no resume** | No rewrites / incompatible save keys; Monster persistence needs explicit finished contract |
| Dialogue / Graphics UI | Protected V2 dialogue and Graphic display + ONE Pico button renderer in independent architecture; legacy built-in V2 Pico is an inherited compatibility path, not a second engine to extend | PR61 `c8ec26ecdc9a91961b2d9c7077a44928ad701299` plus PR81 Pico interface candidate | **Existing V2 baseline, unified host integration HOLD** | No graphic regeneration; dialogue 108px normal, 140px 3-line, safe area; do not let multiple button owners run in same view |
| Audio / Voice / BGM / SE | Legacy audio infrastructure isolated from new audio-free runtime | Frozen under Issue58 | **Explicitly deferred until S015** | No change now; real recognition ≠ license to modify BGM/Voice |

`Communication` (question lifecycle), `schema/Story loader`, and Story-to-Battle and Pico adapters are **components**, not permission to make parallel engines. They must have exactly one authoritative implementation at integration time.

## Director-approved UI contract
- Story line: `次へ` + `ピコサポート`; expanded: `次へ` + `英文を見る` + `日本語を見る` + `もう一度聞く` (replay disabled under audio freeze).
- Monster Battle/Mistfang: `話す` + `ピコサポート` + `冒険に戻る` in the **same horizontal control row**.
- Hints 1→2→3→3, reset on question change; third hint retains approved English vocabulary. Normal 108px, support/feedback 140px, relative to 1560×720 reference; responsive device checks are required.
- Rescue never forges a correct answer; stale speech callbacks must not advance; State/Judge/Save are NOT Pico's responsibility.

## Release gating: clear distinction
1. **Architecture LOCK (this document): YES.** Nine responsibilities and fixed historical/candidate references. No more redesigning engines for each Story.
2. **Pico standalone baseline: YES** (Chromium PASS); **independent QA sign-off: NO** for new extracted candidate.
3. **V2 Story S005–S007 reference: YES**, CI PASS; **complete merged game: NO**.
4. **Monster Battle + Story + Pico integrated game: NOT YET certified**. Generic/Mistfang browser tests are evidence, but fixed complete-game smoke/real device/Save/S008 transition requirements remain.
5. **Judge S008 release: HOLD**. Remaining source-hash guard failures compare different frozen S008 baselines; they must be adjudicated from approved corpus, not hidden or rewritten merely to make tests green.
6. **Audio release: NOT IN SCOPE**, no change before S015.
7. **Independent QA Lab alone judges final release PASS**. Director alone authorizes Production integration. Do not claim all nine are production-ready while gates are open.

## Engineering policy
- Do not create additional competing engines, parallel branches, or redesign the approved UI. Apply minimal bug fixes to the owned module only after a reproducible case.
- Freeze known-working versions by full commit SHA, not PR number, latest branch HEAD, or verbal completion claims.
- For every new Story, prefer data/Graphics/Communication definitions. No core changes unless there is a documented, Director-approved need.
- Keep unresolved issues localized: independent Pico, S008 Judge/data, Battle persistence/transition, speech real devices. Do not rerun all historical audits as an excuse not to implement.
- Next deliverable is a **single playable game** assembled from the pinned modules, validated in Chrome, with independent QA and Director gates. No Production changes in the meantime.

## Recorded evidence at time of lock
- PR61 `c8ec26ecdc9a91961b2d9c7077a44928ad701299`: `Common Engine V2 Isolated Prototype` and `Common Engine V2 Audio-Free Prototype` SUCCESS.
- PR81 `0a7e4f9f64738662c72f85343cabcabdac0b2bb5`: `Pico Support standalone acceptance`, `Pico shared UI three-engine contract`, `Common Engine V2 Audio-Free Prototype` SUCCESS; `Independent Pico Support API 1` and `Common V2 rebuild current-contract regressions` FAILURE (existing S008/reference comparisons; not release PASS).
- Current intended release gates: GitHub Issue #58 and independent audit Issue #60.
