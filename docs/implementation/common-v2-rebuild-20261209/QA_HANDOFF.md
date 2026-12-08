# Independent QA handoff — Common V2 rebuild V1

Date: 2026-12-09 JST. Status: implementation candidate; independent QA / Director HOLD. Never merge Production from this task.

## Fixed source and architecture

Source: PR70 `27b7857676434347a48be4008e1a150e20b99fd9`; certified reference PR61 `c8ec26ecdc9a91961b2d9c7077a44928ad701299`. Spec was committed locally before implementation (`bc0fe53`), then published as design-only `0e24ff09b67b2adcdacea7ca0ec13b2e340b7ebf`. One independent branch: `rebuild/common-v2-pico-20261209`. The exact implementation SHA, changed-file ledger and immutable URLs are in the Draft PR, avoiding a self-referential SHA inside its own tree.

See [formal screen/state table and structure diagram](REBUILD_SPEC.md) and [audit/test-migration rationale](AUDIT.md). Canonical entry is `prototype/common-engine-v2-audiofree/unified.html`. Legacy bridge/play/demo pages remain separate compatibility harnesses; they do not define current product UI.

| Responsibility | Implementation | What changed / reuse evidence | Regression |
| --- | --- | --- | --- |
| Story progression | runner.cjs | existing authored interpreter reused; all Stories now use skipQuestion; durable next-cursor save precedes skip commit | all42 questions, late ASR, double skip, quota failure |
| Graphic | graphic-view.cjs + shared CSS | validate existing paths, resolve prior authored backdrop, one uncropped inner 1560x720 Stage | Git blob preservation; image decode; five viewport geometries |
| Dialogue/buttons | screen-model.cjs + player-view.cjs | sole frozen control registry/projection; renderer only renders; leases reject old DOM callbacks | exhaustive state policy; 336 actual DOM cases; no stop or ordinary3 |
| Pico Support | existing communication.cjs + pure projection | approved stage/hint/feedback implementation unchanged; compatibility actions never choose product buttons | approved original tests + exact authored hints/all42 stages |
| Judge | judge.cjs + frozen rules | byte-identical to chosen source | existing approved corpus and all model answers |
| Speech | speech-browser.cjs | default contract retained; explicit player terminal-settle option handles missing onend, no Audio/Voice calls | default legacy tests; terminal/interim/error/cancel tests; real12-second timer |
| Save/Resume | existing save.cjs, legacy-save.cjs and cursor maps + player-controller | keys/schema unchanged; stop swallowing save failure; transaction and retry sequencing centralized | 247 legacy mapped positions; browser cursor samples, all42 skip reload, quota/retry |
| Monster | unchanged vocabulary-battle.cjs + common controller/model | original exact-word Vocabulary remains separate from Communication Judge | existing fixture plus a second Vocabulary word, in Chrome: Communication ACCEPT → Vocabulary REJECT/intermediate ACCEPT/complete → document → Save/end |

## Test execution and artifacts

The repo contains executable `rebuild.test.cjs`, `rebuild-browser.py`, and `rebuild-journey-browser.py`; `.github/workflows/common-v2-rebuild.yml` executes the current contract. The older workflow retains legacy compatibility hosts; canonical old-spec UI gates are explicitly replaced by the stronger current-contract workflow. Historical scripts remain readable; do not count removed/skipped historical gates as PASS.

- New policy/lifecycle/domain regressions: 114 tests. Includes every actual question's durable skip and late result, Save failure, stale view/session, Monster and a reproduced notice-lifetime regression.
- Existing broad Node run: 275 tests; expected 275 PASS. The unmodified chosen source fails the old S008 image reference (160/161 before rebuild). ARTWORK_REFERENCE.json explicitly pins all19 hashes to user-selected 27b corrected art; the strict 19-hash/1560x720 test is migrated to that revision and also rejects the obsolete g01 hash. The archived Judge corpus, Story and actual PNGs remain unchanged.
- Legacy Save tests exercise all 247 declared mappings (S005=12, S006=85, S007=150); browser checks 3 cursor samples per Story, reload/switch, unchanged original Save bytes. S008 own V2 scene09 indices3/4/8 are tested. No S008 legacy map is fabricated for catalog legacySave=false.
- Unchanged audio contracts: phase1 43/43, phase2 181/181. Judge, Save serialization, legacy maps, Vocabulary and Story/Graphic contents are preserved.
- Real Chrome/Chromium with simulated ASR: all42 questions ×8 states; before/listening/REJECT/UNKNOWN/permission/network/no-speech/timeout. Verify control names/counts/left placement, Goal/hint fit, viewport/hit test before clicking rescue, retry/stage retention, exact next authored step, old button/ASR invalidation and saved-skip reload. Timeout in this matrix is accelerated to200ms; the compatibility suite additionally waits for the real12-second timer.
- Full native-data runs: 418 lines /42 accepted questions; separate all-skip runs: 418 lines /42 skipped questions /0 ACCEPTs. Both finish all four Stories and reload their ending. Original S006 16-page document remains intact.
- S008 all19 corrected PNGs decode at1560x720 and are shown on the common Stage; first-display screenshots are saved. No Graphic was edited/regenerated. Their140px safe region and common108/140 overlay remain in the same coordinate system.
- Portrait, landscape, PC, height-only resize are tested. This is simulated viewport geometry, not physical iPhone validation.
- A deliberately obsolete bootstrap with the wrong digest is rejected by SRI and cannot produce the abolished control. HTML and bundle/JS/CSS versions are produced together by build-browser.cjs; an old runtime is rejected by PLAYER_UI_VERSION.

Typical commands (environment paths may vary):

```sh
node --test prototype/common-engine-v2-audiofree/rebuild.test.cjs
node prototype/common-engine-v2-audiofree/build-browser.cjs
node prototype/common-engine-v2-audiofree/check-runtime-isolation.cjs
python prototype/common-engine-v2-audiofree/rebuild-browser.py S008
python prototype/common-engine-v2-audiofree/rebuild-journey-browser.py --mode full
python prototype/common-engine-v2-audiofree/rebuild-journey-browser.py --mode skip
python prototype/common-engine-v2-audiofree/rebuild-journey-browser.py --mode compat
python prototype/common-engine-v2-audiofree/rebuild-journey-browser.py --mode monster
```

`CHROME_EXECUTABLE` selects an installed Chrome/Chromium. `REBUILD_EVIDENCE` selects an external output directory. `PICO_URL` selects the full immutable HTTPS unified.html URL and `PICO_LABEL` separates HTTPS evidence. ASR is mocked, while the real renderer, runner, Judge, Save and browser layout execute. Monster test changes only intercepted fixture data, not product Story files.

## Independent QA request / residual HOLD

Use the final Draft PR SHA and compare to the fixed source, not to a moving branch or old PR64 preview. Re-test physical microphone/permission/timeout and iPhone Safari/Safe Area/readability; these are NOT claimed PASS. Confirm all state-table controls, all42 rescue cursors, persistent skip without acceptance, old results/callback rejection, all19 corrected S008 frames, and the Vocabulary boundary.

S005 fourth question is immediately followed by the fifth in the authored source; this is the correct next step, not a reason to skip an additional question or alter the Story. Completion flags at the authored ending mean Story completion, not correctness records for skipped questions.

The base old-image golden mismatch remains in before logs; its reference migration is explicit. Historical three-action/stop UI scripts remain archived, not current acceptance gates. Independent QA must decide certification using the current authorized specification and corrected artwork, without treating implementation tests or CI SUCCESS as independent final PASS. Existing Source branches, PR61 and Production are unchanged. Only Director may approve Production integration.

Monster validation adds only a second word to intercepted synthetic fixture data; product fixture/Story/Battle data remain unchanged. Intermediate Vocabulary ACCEPT must remain in Battle. Mid-battle word-index persistence is not added to the existing READY-only Save format.

## CI gate migration ledger

| Former canonical gate | Current replacement (same/new stronger behavior) |
| --- | --- |
| unified-fullflow + unified-s007 | full journey: all four Stories/418 lines/42 ACCEPTs, authored languages, Save/reload |
| unified-success | full journey accepted auto-advance plus all42 question state jobs |
| unified-hung-mic | all42 ×8 state/hit-test/rescue/retry/late-result jobs; compat real12-second timeout |
| unified-browser geometry | all42 108/140 checks + five-size viewports/text-fit/Graphic full-frame checks |
| old original S008 PNG reference | fixed user-selected27b ARTWORK_REFERENCE: 19 hashes/dimensions, obsolete-g01 negative check |

Original Node domain/legacy/audio assertions remain, apart from the documented source-wiring-to-behavior test migration. New all-skip, durable quota failure, mixed-bootstrap rejection and multiword Monster cases strengthen coverage; they do not accept the abolished states.
