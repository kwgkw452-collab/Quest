# Mistfang — 3-weather-word Battle (Draft / QA HOLD)

This is the approved Mistfang narrative and four original graphics on the **same existing Monster Battle Engine and Pico Support**. It is not an extra engine. It is standalone, not routed from Production and not linked to S008 yet.

- Entry: [Mistfang in Chrome](https://raw.githack.com/kwgkw452-collab/Quest/architecture/pico-story-battle-contract-20261213/prototype/monster-engine/mistfang/index.html)
- Approved narrative copied byte-for-byte from PR80 fixed SHA `abb44ecdaa72e0cf52c479ff7595c84a4defbaa1` Story JSON. Dialogue: Morning Garden → fog → Mistfang protects villagers → three weather words → ending.
- Original 34-word set copied byte-for-byte from the PR80 original vocabulary and verified against PR50 stage.cjs list. Three distinct vocabulary words, not 34, clear the fog.
- Original 4 graphics are loaded unchanged from PR50 approved fixed SHA `a04c4e7768e62d633bc813bab12535b74d896ced`; `mistfang_stage_0.png` through `mistfang_stage_3.png`. Their expected dimensions are 1560×720. They are not regenerated, modified, or copied to this PR.
- Stage mapping: 0/1/2/3 correct answers → original art 0/1/2/3. The last art shows the Long River Village sign.
- The same shared Pico `createPicoSupport` + `createView` serves Story and Battle; no copy of its implementation.
- Hint stages: Japanese/Japanese/English: 1→2→3→3, reset on next accepted distinct word.
- Uses immutable certified PR61 Story Runner and browser Speech adapter. Browser may ask for microphone permission; no AI API is used.
- Battle stores only volatile session state; refresh starts from the intro. The old PR50 save/restore/tabs implementation is deliberately not reused.
- Rescue does not mark a vocabulary answer correct. Ending success dialogue is never shown on rescue.
- No changes to PR61 certified code, production, S005–S008, Mistfang source graphics or common Pico CSS.

## Validation

`node --test prototype/monster-engine/mistfang/mistfang.test.cjs`

`python prototype/monster-engine/mistfang/browser.test.py` (Playwright Chromium; network access required for immutable bundle and art)

The Chrome test completes all 12 intro lines, clicks real shared Pico UI, checks hints and the four graphic stages, three distinct spoken words, rejected duplicate/incorrect words, success ending, refresh, rescue, and screenshots at 1560×900 and 390×844. Only SpeechRecognition is mocked. Independent QA, actual microphone and iPhone remain HOLD. The dedicated GitHub Actions workflow executes both suites.

S008 integration is intentionally **not** part of this standalone candidate; it needs Director/QA approval and the correct Night → Morning → Monster Battle → Story progression.
