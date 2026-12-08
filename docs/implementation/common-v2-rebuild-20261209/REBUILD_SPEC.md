# Common V2 / Pico Support rebuild — testable specification

Date: 2026-12-09 JST. Implementation authority: Director's rebuild V1 instruction in this chat.
Base: S008 PR70 HEAD `27b7857676434347a48be4008e1a150e20b99fd9` (verified latest). Reference: PR61 `c8ec26ecdc9a91961b2d9c7077a44928ad701299`. PR71 is a separate older-content alternative, not the chosen source. Production and both existing source branches remain untouched. Independent QA decides final PASS; Director authorizes Production integration.

## Authority and frozen content

Reuse the current governing QA61-01 addendum in `docs/COMMON_ENGINE_V2_UI_SPEC_V1_LOCK.md`, approved Pico PR59, and the Director's latest explicit button/rescue requirements. Historical feedback-only-140 and stop-button requirements are superseded, not silently re-certified. Preserve every S005–S008 Story/Graphic blob from the chosen base, including all 19 corrected S008 1560x720 PNGs and their 140px safe band. Preserve Judge rules/corpora, Audio/Voice contracts and S001–S004. No Story-specific runtime branches, new game feature, audio research or Save schema.

## Screen state table — single UI authority

All in-stage controls are intrinsic-width, left aligned, one row. Rescue is an independent row below the Stage. The Stage and rescue must fit together in the viewport; Graphic and Dialogue share the same scale. Reference coordinates are the inner 1560x720 Stage, excluding its border.

| Formal screen | Height | In-stage buttons, exact order | Rescue | Transition |
| --- | ---: | --- | --- | --- |
| Story normal | 108 | 次へ / ピコサポート | absent | next authored step / open this line's support |
| Story support | 108 | 次へ / 英文を見る / 日本語を見る / もう一度聞く | absent | current line language only; next resets this presentation |
| Communication READY, Support0 | 108 | 話す / ピコサポート | 冒険に戻る enabled | talk / authored hint / skip |
| Communication hint1/2/3 | 140 | 話す / ピコサポート | enabled | 0→1→2→3→3; no Judge result fabricated |
| Communication LISTENING, Support0 | 108 | 話す disabled / ピコサポート | enabled | terminal result, timeout, support interruption or skip |
| Communication LISTENING, existing hint | 140 | 話す disabled / ピコサポート | enabled | keep hint stage |
| REJECT / UNKNOWN / speech failure | 140 | 話す / ピコサポート | enabled | feedback has display priority; retry preserves stage |
| ACCEPT | no interstitial | no extra success action | next screen's policy | immediately next authored step |

No three-button ordinary Story state. No `聞き取りをやめる` UI action or handler. The existing Communication `view.actions` field is retained as a compatibility/domain-harness field only; the new renderer and dispatcher must never derive buttons from it. A deliberately injected old `stop` action must be unable to create or execute a UI control. The internal cancellation API is not a player-facing stop button. The sole screen projection defines both rendered actions and the dispatch allowlist.

Japanese translation is only the authored supportText; its button stays present but disabled if absent. Replay remains present and disabled during the audio freeze. Document pages/languages and Vocabulary Battle's existing controls remain distinct screen kinds; their `冒険に戻る` is the existing leave-to-selection operation, not Communication skip.

## Responsibilities and retained interfaces

```mermaid
flowchart LR
  DOM[DOM view / Graphic view] -->|leased command| Session[Player controller]
  Session --> Model[Pure screen model: sole button policy]
  Model --> DOM
  Session --> Runner[Story runner: authored cursor / flags]
  Runner --> Communication[Communication: support / attempts]
  Communication --> Judge[Unchanged tri-state Judge]
  Runner --> Battle[Unchanged Vocabulary Battle]
  Session --> Speech[SpeechRecognition adapter]
  Speech -->|recognize/cancel port| Communication
  Speech -->|recognize/cancel port| Battle
  Session --> Save[Existing Save store / legacy cursor adapter]
  Runner -->|durable skip checkpoint| Save
```

- Runner alone advances scenes/cursors, sets authored flags and creates question/Battle instances. No DOM, Story-ID branches or microphone implementation.
- Communication alone owns hint stage, recognized feedback and attempt invalidation. Judge remains unchanged. Legacy view action metadata does not own product controls.
- Screen model is a pure projection of domain and presentation state. It owns all button names, counts, disabled states, and 108/140 policy.
- Player controller owns session/request/render leases, command validation, auto-advance, checkpoint sequencing, and document/ordinary-language presentation state. Old callbacks and load/speech completions cannot operate on a replacement session/view.
- DOM view only renders the projected model and sends leased IDs; Graphic view validates paths and resolves the last authored backdrop on resume. Neither decides Story or Judge progression.
- Speech adapter remains audio-independent. Keep its existing default onend contract for callers. The player opts into settling valid terminal results/errors without waiting indefinitely for an omitted onend; cancellation invalidates old callbacks.
- Save store, key names, schemaVersion=1 and legacy mapping are reused. S005–S007 legacy maps remain authoritative. S008 own V2 saves are supported; no legacy cursor map is invented for S008 when catalog says legacySave=false.

## Communication skip transaction

Skip is common to every Story: invalidate recognition, stop listening, persist READY cursor at the next authored index with unchanged flags, then commit cancellation/advance. Never emit ACCEPT or write a correctness flag for skip. If a durable write fails, remain at the current question with its support stage and allow retry; do not silently advance and later repeat that question on reload. Multiple clicks, old ASR/Judge results and old session callbacks cannot advance twice. The next authored step may be a line, challenge or scene transition; preserve its order. New question starts at support0.

ACCEPT uses the existing Judge and advances without an extra success screen. Save errors are surfaced, not swallowed. A failed load/restart must preserve the previous checkpoint. Existing synchronous store remains the production adapter; asynchronous/failing ports are exercised in tests.

## Planned regression and acceptance mapping

| Requirement | Implementation boundary | Tests |
| --- | --- | --- |
| Sole control policy / deprecated control cannot revive | screen-model + dispatcher + view | exhaustive screen states, malicious legacy actions, old render lease, real DOM |
| Same authored content / Judge / audio | retained modules + bootstrap | protected Git blob audit, existing Node suites and audio contracts |
| Safe skip, no acceptance, no replay on resume | runner transaction + controller | every real challenge; failure/late result/save failure; all-skip browser completion |
| Support and retry | Communication reused | all42 questions, 0/1/2/3/3, error/retry, next0 |
| Ordinary 2→4 and languages | screen model/controller | every authored line; no invented translation; disabled replay |
| Reference geometry / safe art | Graphic/DOM view + shared CSS | Chrome PC/portrait/landscape, 108/140, hit tests, 19 image decodes |
| Save / legacy compatibility | unchanged store/maps | existing all-position migration tests, browser reload, skipped-cursor reload |
| Monster connection / Judge separation | unchanged Vocabulary module + controller | synthetic authored line→Communication→Battle→document→end; exact vocabulary vs Communication tri-state |

Run existing tests without silently rewriting their criteria. Any obsolete assertions conflicting with the latest instruction are reported separately from current-contract regressions. Chrome uses simulated ASR with real runner/Judge/DOM; actual microphone and iPhone Safari remain explicitly unverified unless tested. Create a new Draft PR based on the S008 branch; independent QA handoff includes exact SHA, fixed URL, raw logs/screenshots, changed-file audit and remaining HOLDs.
