# S008-only minimal Judge connection — QA / Director HOLD

## Fixed provenance

- Work branch: `feature/s008-minimal-judge-connect-20261211`.
- Integration base: latest PR73 `7df4b7ea4e33fe8c8321419268e211e2581c1c20`; this already contains the working S008/Pico host. No PR73 branch update.
- Completed Judge: PR74 `d2c416eed157180e90ab922fae8bfd7cb96579f3`. `minimal-judge.cjs` is a **byte-identical copy** of its `judge.cjs` (Git blob `d602765bf2305336ece40465658834dd66d014d9`). No Judge redevelopment.
- S008 registered data: Director-integrated snapshot `31d5a6e89abf97d5ef9401fb54f3a3f1a421c3a4`; the latest base has identical `story.json` and Graphic bytes. S008 source branches were also inspected: certified-addition branch `27b7857676434347a48be4008e1a150e20b99fd9`, clean-master `fe393f0b4f78c7446c4241595ec5cdc5db88e9bd`, restore branch `90d32717b830f5d479f2d53a90162ce657ccf668`.
- G01–G19: existing Director-corrected artwork from `27b7857676434347a48be4008e1a150e20b99fd9`, as pinned by ARTWORK_REFERENCE.json. All 19 are 1560×720 and unchanged.
- Existing legacy Judge is the PR61-certified implementation. Production/PR61/PR73/PR74 are not modified or merged.

## Connection only

`story-judge.cjs` selects `judgeMinimal` for exact ID `S008`, and the original `judge` for every other ID. Both the common bootstrap (`unified.js`) and the formal S008 host explicitly inject this selection into the existing `createRunner` option. The Runner/Communication/Save/Speech/Monster/Pico sources and authored packages are unchanged. The new Judge is not the global default.

The formal host loads this branch's regenerated runtime with SRI, and the branch-local **unchanged** S008 JSON/Graphic. Production's original fixed-stage DOM/CSS/DialogManager remain pinned. `unified.html` is used only for old Story regression, not presented as the formal S008 screen.

The existing host initially squeezed the three-line listening display into108px before Support was opened. The host's existing140px selector now also includes listening; ready/ordinary dialogue remains108px, while Support, listening and feedback use140px. No fonts, positions, content or Pico state rules were changed.

## Chrome reproduction

Use the immutable commit URL for:

`verification/s008-formal-pico/index.html`

This starts at the beginning. The same URL with `?resume=1` resumes its existing Save; the Save format, key and semantics are unchanged.

Local/CI reproduction (Node22+, Python Playwright, installed Chrome):

```sh
node --test prototype/common-engine-v2-audiofree/s008-judge-connection.test.cjs
node prototype/common-engine-v2-audiofree/build-browser.cjs
git diff --exit-code -- prototype/common-engine-v2-audiofree/quest-v2.browser.js prototype/common-engine-v2-audiofree/unified.html verification/s008-formal-pico/index.html
CHROME_EXECUTABLE=/path/to/chrome S008_EVIDENCE=/tmp/s008-evidence python prototype/common-engine-v2-audiofree/s008-judge-browser.py
CHROME_EXECUTABLE=/path/to/chrome REBUILD_EVIDENCE=/tmp/old-evidence python prototype/common-engine-v2-audiofree/rebuild-journey-browser.py --mode full
```

Set `S008_URL` to the immutable **formal** host URL and `S008_LABEL=https` to repeat the same test on HTTPS. Local and remote product asset hashes must match. No Save cursor is injected. Only browser SpeechRecognition is mocked; real Judge, runner, UI, Graphic and Save execute. A test-only wrapper logs which Judge the bootstrap actually passes, and every utterance/result. Speech/mic hardware is not claimed.

## Local verified scope

- New connection Node suite35/35, including all fixed30 Judge cases, precise per-Story selection, registered S008 tri-state corpus, byte-identity of the completed Judge, original order and16-scene runner ending.
- Formal S008:16 Scenes,106 original dialogue lines,10 Communication questions and19 decoded1560×720 Graphics, original order unchanged; new Judge trace present for all10 questions.
- Eight positive grammar variants execute the new grammar branch: articles, noun number and general-verb third-person forms. Q8/Q10 use their existing registered models. Negative attempts on all10 and subject/object reversal on Q3/Q4 never ACCEPT. Unrelated input stays UNKNOWN. No ACCEPT/REJECT candidate is added to source.
- Support1→2→3→3, reset0 at every next question, Story2→4 controls, obsolete stop absent.
- Full run:10 ACCEPT,0 skips; separate pending-recognition rescue run:10 skips,0 ACCEPT, original next displayed step after goto/Graphic transitions, no stale result revival. Both runs save and resume after question5.
- Formal display at1560×720 plus1280×720,844×390,390×844,375×667. DOM rectangles/hit tests,108/140 reference heights, text clipping/overlap and the lower140px Safe Area are checked. All19 Graphic screenshots are saved for visual review.
- Old shared-player journeys: S005141 lines/12 questions; S00659/10; S007112/10; all ends and reload passed. S008 also passed the existing shared-player journey106/10.
- Actual Chrome legacy selection trace for S005/S006/S007; S007 Q4 `Look at birds!` remains UNKNOWN and stays on the question.

`local-results.json` contains the compact evidence; `operation-log.json` records real emitted events and the Judge calls. CI artifact `s008-formal-new-judge` contains full JSON logs and real Chrome PNGs, including all19 Graphics, feedback/hints, finalScene and extra viewports. GitHub PR records the final immutable URL, SHA and CI result.

## Existing FAIL — do not weaken these LOCKs

Whole Node suite:391 PASS /2 FAIL. Both failures compare today's already-approved S008 data to earlier frozen SHA, not to this integration base. The same protected-path diff is already present at7df4b7e and is **byte-identical** on this work branch:

1. `pico-integration.test.cjs`: source freeze against27d8b93f (S008 story.json, #001 snapshot and updated story.test.cjs).
2. `rebuild.test.cjs`: source freeze against27b78576 (S008 story.json).

`inherited-lock-failures.json` records both baseline diffs, hashes and affected files. The legacy Judge and all other frozen product files remain unchanged. These assertions are neither edited nor skipped. Consequently overall CI/acceptance must remain FAIL/HOLD wherever these inherited guards run, even if the new connection and Chrome job pass. Reconciliation of those historical LOCKs is a separate Director/QA decision; this task does not authorize altering them.

## Unverified / hold

Physical iPhone Safari, actual microphone/ASR quality and independent QA final certification are separate work. Local/Synthetic Chrome PASS is not Director approval. Production merging is prohibited. Keep the new PR Draft and HOLD, and disclose the inherited CI failures.

### Font-independent clipping measurement

The first Linux CI formal-host run stopped on the initial Story Support screen: DOM Range font boxes included Noto CJK ascent/descent whitespace outside the line container, although its PNG showed complete visible text. The test now measures actual glyph ink with Canvas TextMetrics at the element's unchanged computed font/weight/size and DOM Range position. Unknown font measurements fail; the same container, viewport and button-overlap bounds remain mandatory. Raw font-box overflow is retained as `fontBoxOverflow` diagnostics. This changes the measurement, not the UI, font, height, expected text or acceptance criteria. Every ordinary Story line is now checked in addition to question states. The original failing CI image remains available on the PR's earlier run for comparison.
