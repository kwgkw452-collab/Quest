# Pre-implementation audit

- PR61 and chosen PR70 latest HEADs match the supplied SHAs. PR70 adds current S008 and revised safe-area images; its latest skip change modifies runner/bundle/UI. PR71 copies earlier S008 graphics and is not substituted for the specified newer branch.
- `unified.js` mixes bootstrap, Save migration, Graphic restoration, Story advancement, microphone requests, rendering and document presentation. Both domain `v.actions` and local render branches decide controls. LISTENING exposes `stop` and maps it to the abolished label.
- Return dispatch branches on `storyId === 'S008'`. S008 skips, while S005–S007 go to RETURNED/selection and may resume the same unsolved challenge. This is a direct shared-engine inconsistency.
- UI checkpoints catch and log storage failure but proceed. A displayed skip can therefore leave an older saved cursor and repeat after reload. Runner skip itself does not durably save.
- Detached DOM controls have no render lease. Old ordinary/Communication handlers can still be invoked after replacement. Session/request guards exist for asynchronous Story/Speech results and should be retained in one controller, not duplicated in view functions.
- Communication's support/Judge/late-attempt logic already has useful isolation and approved regression coverage. Judge, Save serialization, legacy cursor mapping and Vocabulary Battle are separately implemented and are reuse candidates.
- Speech driver normally waits for onend even after onerror/onresult. The player needs an explicit terminal-event option while preserving the default compatibility behavior and the Audio/Voice freeze.
- Graphic is background-size:cover in the baseline; the common 1560x720 inner frame and one viewport-owned rescue surface should be explicit, avoiding independent artwork cropping/scaling. S008 corrected image bytes remain frozen.
- Baseline tests, compatibility metadata and historical docs include old stop/three-action expectations. Keep those results identifiable. New screen-policy/DOM tests must cover the latest approved states and reject obsolete controls, instead of weakening assertions to accept either version.

## Test migration required by the new ownership boundary

`approved-pico-parity.test.cjs` previously checked the literal source call `setText(v.goalJa,v.displayText)` inside unified.js. That wiring disappears when rendering is separated. Keep the approved no-invented-prompt and authored-display invariants, scan all new UI modules for the prohibited generic prompt, and assert exact goal/displayText through the pure projection. No authored hint, Judge corpus, Graphic hash or historical control-domain API expectation is relaxed. The base S008 Graphic hash test already FAILs (160/161 baseline): it expects pre-correction PNGs while the required current source contains the approved 19 safe-area replacements. Preserve that baseline FAIL as before evidence; the explicit current-artwork reference migration below verifies all chosen-base Git blobs.

## Canonical entry and resource consistency

The official rebuilt player is unified.html. The frozen optional legacy bridge/play hosts remain compatibility harnesses; they are not alternate implementations of the new screen policy. The canonical entry loads one generated bundle containing the model/controller/views and a thin bootstrap. Build-generated hash query strings and SRI bind CSS/bundle/bootstrap, and PLAYER_UI_VERSION rejects a legacy bundle instead of falling back to old UI. Mixed-resource rejection is tested in real Chrome; no Version Manager feature or audio bridge behavior is added.

## Fault-transition validation

A new cross-operation test reproduced a Save-error notice shadowing later recognition feedback in the first controller draft. The notice is now retired at the single validated-command boundary, not cleared in scattered handlers. The regression captures FAIL before and PASS after, preserving Goal/support and feedback priority. This is presentation-state lifetime management; no Judge, authored text or Save schema changes.

## Explicit current-contract test reference migration

The earlier baseline finding remains in raw logs: the selected 27b source fails the old S008 PNG golden test. The new ARTWORK_REFERENCE.json records SHA-256 for exactly the user-selected 27b corrected G01–G19. The Story test now uses that fixed image reference, still checks all19 hashes and1560x720, and rejects the old g01 hash. Its 140 Judge corpus, goals/rules and all Story/Graphic bytes are unchanged. This changes the test's artwork revision, not its strictness, and is not a LOCK recertification.

Old canonical UI CI steps pointed at five unified-* scripts whose expected stop/three-action layouts contradict the latest instruction. Their current-contract replacement is the executable workflow common-v2-rebuild.yml: four Story state jobs plus full/skip/compat/Monster journeys and domain-policy regressions. Historical scripts remain readable; compatibility play/demo/audio tests remain in the original workflow. No obsolete state is accepted merely to turn CI green. See QA_HANDOFF for the before/after gate mapping.
