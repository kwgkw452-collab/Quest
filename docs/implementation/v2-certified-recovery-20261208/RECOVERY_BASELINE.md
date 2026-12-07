# Eigo DE Quest — Certified Common Engine V2 Restoration Baseline

Date: 2026-12-08 JST
Status: **BASELINE FIXED / PRODUCT RESTORATION NOT YET IMPLEMENTED / QA HOLD**
Authority: Director final integration decision; independent QA only may sign final PASS.

## Immutable source of truth

- Repository: `kwgkw452-collab/Quest`
- Recovery branch starts at PR #61 independently QA-certified SHA: `c8ec26ecdc9a91961b2d9c7077a44928ad701299`
- Pico Support certified PR #59: `a870dd1ddf49c4513cf5b438f73b879befa67a0f`
- S008/Mistfang content reference (not automatic acceptance or engine upgrade): PR #63 HEAD `91f6a9ceb5d797806c609ccf43d8039cfaa14878`
- Rejected experiment: PR #64 HEAD `2e73dbd76dc280dfcfae205dd4f62a15cf5736f3` — Director FAIL, do not cherry-pick.
- Official gate: Issue #58; PM audit: Issue #60.
- Production: `s005-fixed-195-stage-clean-test`, verified HEAD `70706cfa8dd7efd404b1fb45ef2ec9254e82ca4f`; do not merge.

## Provenance of change sets (GitHub compare, 2026-12-08)

**Certified PR #61 → S008 PR #63**: 7 commits; changes primarily new `images/008/s008_g01.png` through `s008_g19.png`, `prototype/common-engine-v2-audiofree/stories/S008/` (story, QA corpus, tests, handoff), catalog, Mistfang source/assets and a workflow. **No changes to `prototype/common-engine-v2-audiofree/unified.js`, `unified.css`, or `unified.html` in this comparison.** This establishes an isolation path, NOT an S008 QA PASS.

**S008 PR #63 → broken PR #64**: 24 commits; edits include `unified.js`, `unified.css`, `unified.html`, `runner.cjs`, `quest-v2.browser.js`, scripts and Story S008 question/test data as well as workflows and LOCK. This is not a safe patch to cherry-pick wholesale. Inspect and classify each file before any transfer.

## Recovery contract / implementation sequence

1. **Do not patch PR #64.** Keep Draft/HOLD; the Director's latest practical test is FAIL irrespective of developer's 336 mocked Chromium PASS.
2. **Lock certified V2 implementation unchanged** on this branch while auditing exact hashes of `unified.js`, `unified.css`, `unified.html`, `runner.cjs`, `quest-v2.browser.js` against PR #61. Do not recreate Pico Support behavior or UI.
3. Add only approved, self-contained S008 Story/Graphic resources from PR #63 via isolated commits. Before import, classify S008 catalog changes, S008-only tests, and Mistfang separately; keep Story and Monster Battle independent. Do **not** bring over PR #64 common-engine changes or unapproved changes. No unilateral S008 Story revision.
4. Test first with **unchanged certified V2** for S005–S007. Record all 32 Communication outcomes, 108/140 layout, Pico Support 0→1→2→3→3, rescue skip, 2→4 dialogue buttons, replay disabled when audio frozen, saved cursor compatibility, unchanged media.
5. Only then test S008 as an **additive Story on the certified engine**. If a genuine incompatibility is demonstrated, produce a specific before/after failing reproduction and a narrowly scoped separate proposed exception — no silent engine edits.
6. Final artifacts must include fixed SHA, per-file source hashes, full reproducible test log, screenshot/DOM evidence (same URL and browser mode as Director), S005–S008 preview URLs, CI outcomes with existing FAILs explicitly shown, and an independent QA Lab handoff.
7. **Do not ask Director to retest until independent QA has separately confirmed the exact failure resolution.** No Production changes until explicit Director approval.

## Current status

- The recovery branch was created from the certified SHA; documentation added separately.
- No restored S008 feature code, Story/Graphic changes, or production merge have been performed by this baseline record.
- PR #64 remains unapproved FAIL. No claim of independent QA PASS for new branch.
