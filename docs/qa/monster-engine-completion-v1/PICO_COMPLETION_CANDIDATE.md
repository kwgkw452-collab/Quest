# Independent Pico completion candidate — 2026-12-14

Continue existing PR81 / architecture/pico-story-battle-contract-20261213 from ec9d3303bc68cd6340cefab6f5c48ebb44189f14. No new engine, branch, PR or Production merge.

## Changes

- Generic Monster browser host now requests the same existing `inlineRescue:true` API already used by Mistfang. Battle buttons are 話す / ピコサポート / 冒険に戻る in one dialogue row.
- Rebuilt the existing common browser bundle: the committed Pico source had inline-rescue support but its generated copy did not. HTML changes are generated integrity/version digests only.
- Pico source, CSS and public API are unchanged. Story remains 次へ / ピコサポート, then 次へ / 英文を見る / 日本語を見る / もう一度聞く. Replay stays disabled.
- Added an inline-rescue contract test covering Story isolation, Battle listening, exact order and expired actions. Browser geometry now checks the approved inline row instead of the former separate rescue row. Source hash verification ignores redirect responses but still requires every final source hash.
- The Monster protection test now separates authorized Pico-derived distribution files from frozen core sources. Every original non-Pico bundle factory is compared byte-for-byte with ff580124. Story, Graphic, Audio, Judge, Speech and Save remain frozen. The two pre-existing Story-original checks are unchanged and remain FAIL.

## Protection

PR61 c8ec26ecdc9a91961b2d9c7077a44928ad701299 is immutable and unchanged. Mistfang still loads that exact runner/Speech bundle. No Story, Graphic, vocabulary, Audio, Judge, Save, runner, communication, schema, existing LOCK, or Production source changes.

## Validation and limits

Use actual installed Google Chrome with `CHROME_EXECUTABLE=/Applications/Google Chrome.app/Contents/MacOS/Google Chrome`. Browser tests use mocked SpeechRecognition only, not real microphone acceptance.

- Pico + three-engine + Monster + Mistfang Node: 59/59 PASS.
- Generic Battle: five viewports, Story 2→4, Battle 3 adjacent controls, recognition/failures, hints, stages, rescue and reload.
- Mistfang: PC and narrow portrait, original four images, Story/Support/3-word Battle/ending/rescue.
- S005–S008: existing rebuild-browser.py, eight speech/interaction states per question, hint progression, retry, visible rescue and hit tests, stale recognition and saved restart. See exact logs submitted with the candidate.

Remaining repository failures: pico-integration.test.cjs's frozen authored-data check and rebuild.test.cjs's original Story byte check detect already-committed S008 source/archive differences. Fixing these by reverting approved Story or changing historical expected originals is outside the user's authorization. They have not been changed or hidden. Therefore overall acceptance remains HOLD pending PM reconciliation, independent QA, real microphone/iPhone and Director acceptance.

## Reproduction

`node --test prototype/pico-support/*.test.cjs prototype/monster-engine/monster-engine.test.cjs prototype/monster-engine/mistfang/mistfang.test.cjs`

Run prototype/monster-engine/browser.test.py and prototype/monster-engine/mistfang/browser.test.py with Playwright and the Chrome executable above. Run prototype/common-engine-v2-audiofree/rebuild-browser.py separately for S005, S006, S007 and S008. Do not modify Story or historical frozen checks to make them pass.
