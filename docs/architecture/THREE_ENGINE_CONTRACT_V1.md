# Eigo DE Quest — independent Story / Monster Battle / Pico Support contract V1
Date: 2026-12-13. Status: SHARED PICO / BATTLE DOMAIN BRIDGE IMPLEMENTED; BROWSER VIEW NOT YET VERIFIED / HOLD.

## Why this split exists
Do not repeatedly implement Pico controls in each Story or monster. S005 provides the Director's acceptance reference for dialogue behavior. PR #61 (c8ec26ecdc9a91961b2d9c7077a44928ad701299) is the certified common Story runner/audio-free baseline. Independent Pico module already exists at `prototype/pico-support/index.js` on Pico branch SHA 7df4b7ea4e33fe8c8321419268e211e2581c1c20. The module implements `mode:story` and `mode:question` but NO `mode:battle`: this is an important boundary.

## Three independent responsibilities
1. **Pico Support (single UI owner)** — `PicoSupport.createPicoSupport` is the ONE state machine for the text, support-stage 1→2→3→3, buttons, displayed feedback and rescue. `PicoSupport.createView` is the ONE DOM renderer; no Story- or Battle-specific handcrafted button templates. It has no knowledge of storage, speech API, Judge, story scenes, vocabulary or graphics. Public API version 1 is frozen unless approved.
2. **Story Engine** — Certified QuestV2 Story runner, scenes, dialogue and Communication Judge. Story's adapter translates a current question/line into Pico Support input; the engine never renders Pico controls itself.
3. **Monster Battle Engine** — Reusable vocabulary-specific domain logic: approved words, unique answers, progress 0→3, graphics stage 0→3, microphone observation, cancellation and skip policy. It emits a *question-like* observation to the SAME Pico Support API; it never creates buttons, dialog boxes, or a duplicate Pico state machine. Monster-specific data are images, vocabulary, and narrative only.

## Required battle adapter contract
- Input maps to `PicoSupport.update({apiVersion:1,key,mode:'question',goalJa,hints:[s1,s2,s3],speech:{state:'ready'|'listening',recognizedText,feedbackJa}})`.
- `createView.render(screen, dispatch)` owns DOM/buttons. `REQUEST_SPEECH` invokes the domain's mic; `OPEN_SUPPORT` calls Pico's `act`; `SKIP_QUESTION` invokes a **documented** Battle rescue policy (no fake correct answers).
- The recognized wrong transcript must be displayed as `<transcript> と聞こえたよ。`. No recognition must display an accurate no-speech error.
- The support stage resets for a new vocabulary **challenge/word** key and reaches 1→2→3→3 for a fixed key.
- The same Pico view provides the rescue action, visible *and operable*. A two-button question row plus a separately rendered rescue button is **not** a four-button question row. Director acceptance of the actual placement is required.
- A Story's post-support control count is a separate question: the current Pico V1 model offers four commands (NEXT, SHOW_ENGLISH, SHOW_JAPANESE, disabled REPLAY). Director reported four buttons as unacceptable in Mistfang. Do not copy this behavior into Battle or claim approval; test against S005 real screen and obtain independent QA.
- Graphic is independent of support state and safe-area 108/140 px.
- No save state in Mistfang. Do not transfer or reset S008 saves. S008 link out of scope.

## Boundaries and prohibited changes
- PR #61 core and certified S005–S007 unchanged.
- PR #75 S008 story/Judge/Graphic and validated standalone URL unchanged.
- Old Mistfang PR #50/#77/#78/#80 implementation code not used as baseline.
- Do not amend a rejected Mistfang with ad-hoc CSS/extra button helpers.
- Only the Pico component's authorized view can create Pico controls; do not create new Pico engines per monster.
- This branch now contains a generic, session-only Monster domain module (`prototype/monster-engine/index.js`), a Pico API adapter (`prototype/monster-engine/pico-bridge.js`), and direct Node integration tests. The adapter delegates all support state and button declarations to the EXISTING `PicoSupport.createPicoSupport` and forwards DOM ownership through `PicoSupport.createView` without duplicating Pico controls. It does **not** yet certify the browser mounting/styling in Chrome/iPhone or Mistfang itself.

## Independent acceptance gates
1. Single Pico module: node test demonstrates Story and Monster *question* screens can both be projected by the same `createPicoSupport()` API without duplicated UI; two-button question row, rescue object, 108/140 height, support 1/2/3/3 and transcript feedback.
2. The domain-to-Pico API bridge is now implemented and tested in Node; the still-required next task is Browser visual/interaction evidence (actual clicks) for S005 and Monster, including rescue visibility.
3. Independently verify S005 baseline non-regression, S008 isolated non-regression.
4. Only after independent QA PASS: build clean Mistfang against separated Story Engine, Monster Battle Engine, shared Pico Support; then later S008 integration as separate decision.
5. Production merge requires Director's explicit approval.
