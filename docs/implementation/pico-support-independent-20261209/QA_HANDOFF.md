# Independent Pico Support 1.0.0 — QA handoff

Draft / independent QA and Director HOLD. No Production merge authorized.

## Starting refs and scope

Latest refs read before work:

| Reference | SHA |
|---|---|
| PR61 | c8ec26ecdc9a91961b2d9c7077a44928ad701299 |
| PR72 requested reference | 27208ef46dfa899d976b7c90c75f2b19b77356bc |
| PR72 latest, used as independent branch base | 27d8b93f31758a7db7094dcc2526f29d64f4cff6 |
| Production | 70706cfa8dd7efd404b1fb45ef2ec9254e82ca4f |
| S008 existing work | 27b7857676434347a48be4008e1a150e20b99fd9 |

Only new branch: `feature/pico-support-independent-20261209`. None of these existing branches is updated. A Draft PR targets PR72's branch solely to show the independent delta; **do not merge it**. No Story/Graphic/Audio/Judge/Speech/runner/Save/Vocabulary product change. S001–S004 unchanged.

PR61/PR72 were references, not a blanket specification. The old `communication.cjs` still serves unchanged legacy domain harnesses, but the canonical host never invokes its hint methods or reads its UI actions/displayText/supportStage. This is tested: all integrated questions retain domain stage0 while independent Pico progresses through 0/1/2/3/3.

## Architecture

```mermaid
flowchart LR
  Data[Existing Story Goal / hints / lines] --> Adapter[Common V2 Pico adapter]
  Host[Common V2 controller / runner] -->|observed speech / feedback| Adapter
  Adapter -->|API 1 input| Pico[Pico Support 1.0.0]
  Pico -->|immutable screen| View[Pico DOM view + pico.css]
  View -->|scoped action| Pico
  Pico -->|NEXT / REQUEST_SPEECH / SKIP_QUESTION| Host
  Host --> Judge[Existing Judge / Speech / Save / Battle]
```

Pico imports no host module, storage, network, SpeechRecognition, Judge, Story cursor or Graphic. Its identity keys are opaque. Package core `index.js` works under Node and directly in a browser without bundling. API.md documents input/output/events and SemVer; VERSION.json/package.json/runtime versions must match. `pico.css` owns reference108/140, left controls and the >=44px rescue inside the stage. The host supplies the unchanged Graphic stage and viewport fitting.

## Change mapping

| Files | Reason / former → current | Verification |
|---|---|---|
| prototype/pico-support/index.js, pico.css, package.json, VERSION.json | Separate API, local state, controls and DOM from common UI | 30 independent contract tests; standalone Chrome |
| prototype/pico-support/API.md, demo.html, demo.js, browser.test.py, contract.test.cjs | Independently usable fixture/demo, API and release contract | No common-runtime/Story requests; 125 standalone DOM cases |
| pico-adapter.cjs | Only authored data/domain observation → API input; event intentions back | 5 host-specific boundary regressions |
| screen-model.cjs | Remove Story/question projection; non-Pico screens only | module source isolation, UI contracts |
| player-view.cjs | Delegate all Story/question DOM to Pico; keep Battle/document renderer | real browser + stale DOM leases |
| player-controller.cjs | Remove language/opened/hint state; consume Pico events | save failure/retry, late result and skip regressions |
| unified.html/CSS/JS | Load Pico stylesheet; remove old fixed rescue and overlapping Pico rules; ABI2 bootstrap | SRI/hash checks, no duplicate control, viewport screenshots |
| build-browser.cjs, quest-v2.browser.js | Include pinned independent API, include Pico stylesheet SRI | repeatable bundle and runtime isolation |
| check-runtime-isolation.cjs | Inspect new adapter/module for per-Story branching | isolation gate |
| rebuild/approved-parity/browser/journey tests | Assert public Pico screen instead of the retired domain presentation | all existing data LOCK and transition requirements retained |
| workflows | Independently test standalone first, then host; trigger host CI on Pico releases | independent CI + existing 12 host jobs |

The old direct screen-model presentation tests now exercise the public Pico API. Their formal 2/4 controls, 108/140, Goal, no-stop and three-stage assertions remain. Browser diagnostics use Pico's rendered data attributes for presentation stage/display mode, while separately requiring the old domain hint stage to stay0. Existing Judge/Save/Story/data expectations are not relaxed.

## Reproduction and test commands

1. `npm test --prefix prototype/pico-support`
2. `python prototype/pico-support/browser.test.py` (Playwright, Chrome installed; optional CHROME_EXECUTABLE)
3. `node --test prototype/common-engine-v2-audiofree/*.test.cjs prototype/common-engine-v2-audiofree/stories/S008/story.test.cjs prototype/pico-support/contract.test.cjs`
4. Run `rebuild-browser.py S005` through S008: 42×8=336 state cases, hints, retry, click rescue, next authored step, durable resume, retired operations.
5. Run `rebuild-journey-browser.py --mode full`, then skip/compat/monster: all four Stories, 418 lines, 42 questions, full vs 42 skips/0 ACCEPT, old Save, quota retry, real timeout, Monster boundary, S00819 Graphics.
6. Run `rescue-visibility-browser.py`: S005/S008 four states×five sizes, page top and normal-play screenshots, actual rescue clicks.
7. Repeat standalone + visibility against fixed SHA HTTPS URLs. Standalone screenshot files start `standalone-`; host screen files use Story/dimensions. JSON contains DOM bounds/hit checks and loaded hashes.

Local evidence is delivered separately and CI uploads artifacts. `contract.txt` is the pre-host milestone; `all-node.txt` is the combined check. The first standalone milestone commit is `3b4f783783dd85751d3510348f2c136981d6998f`, created after 30 Node /125 Chrome PASS and before host changes. Final SHA and test results are pinned in the Draft PR.

## QA acceptance / HOLD

Recheck standalone independence, 2→4 controls, language, Goal always visible, 0→1→2→3→3/reset, feedback/retry, listening rescue, late recognition after skip, no ACCEPT for skip, durable resume, all42, S00819, Battle handoff. Verify rescue/page-top at 375×667,390×844,844×390,390×280 and desktop, not merely after auto scroll.

Chrome is real rendering/DOM/clicking; speech recognition is mocked, except a real-clock timeout check. Physical microphone/iPhone Safari, device safe-area/readability remain **UNVERIFIED**, not PASS. No new legacy S008 cursor map or mid-Battle word-index persistence is invented. Independent QA makes the final determination; Director approval is required before any Production integration. Work is not asked to edit programs.
