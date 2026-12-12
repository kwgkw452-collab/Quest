# Mistfang independent QA handoff

Scope: Issue #76 new build; no Production merge. The work branch began exactly at certified PR61 `c8ec26ecdc9a91961b2d9c7077a44928ad701299`.

Implementation is confined to the new `prototype/common-engine-v2-audiofree/mistfang-v1/` directory, this QA directory, and its new CI workflow. All pre-existing tracked files are protected by an automated Git diff against the certified commit. PR50 is used only for the four approved PNGs and original34-word literal; no old implementation or Save is reused. `MANIFEST.json` is the asset/data provenance record.

## Local verification

- New Node regression:11/11 PASS. Exact required dialogue, schema, no Communication challenge, source34 intact, all34 usable, any3 distinct clear, duplicates/wrong words, full4-stage mapping, restoration, two-client contention, stale line actions, late recognition, quota failure and corrupt/foreign Save isolation.
- Certified common runtime Node suites:201/201 PASS.
- Actual Chrome:1560×720,1280×720,844×390,390×844,375×667. Each plays the12 introductory lines,3 words and2 Ending lines through actual buttons. No game cursor is seeded. All stages decode to1560×720; picture, panel, text and clickable controls stay in the viewport without image cropping/overlay.
- Wrong apple, duplicate sunny/RAINY, microphone denial and recognition interrupted by reload do not advance. Save reload preserves the introductory line, first accepted word/stage and last Ending line. Quota failure does not advance and the same Next can be retried after storage recovers.
- Two actual Chrome tabs share one origin. Simultaneous duplicate sunny/SUNNY! counts1. Concurrent rainy/cloudy completes exactly3, both tabs show the same accepted set and stage4, and a lagging tab reload cannot reset the Battle.
- Required Mistfang Ending is visible on stage4; the Long River Village sign is part of the unchanged approved image. Pico's final Thank you is visible. Actual S008へ進む navigation reaches the pinned S008 initial line `Pico：We are here! Long River Village!` and its decoded Graphic.
- S005/S006/S007 original browser test:141/59/112 dialogue lines,12/10/10 model-answer ACCEPTs,16 document pages, all ends reached, existing Pico stages/reset and Graphic decodes verified. Only local test launch configuration was adapted to the installed Chrome path; no assertion or product file was changed.

`local-results.json` summarizes the Mistfang checks. `certified-stories.json` records the unchanged three-Story browser test. Full new Chrome JSON/PNG are uploaded by CI as `mistfang-v1-real-chrome`; the immutable HTTPS repetition and final CI conclusion are recorded in the Draft PR.

## Reproduce

Run the build, Node and Chrome commands in the module README. Use Python3.12/Playwright1.56 and installed Chrome for CI; local execution used installed Chrome with a compatible Playwright version. The actual mic is mocked, and the quota subcase explicitly simulates a storage exception. All other play/Save/Web Locks/Graphic behavior is real. The S008 handoff target is immutable and preserved, not rebuilt here. Its separate independent QA status is not re-certified by this connection check.

## Independent gates remaining

Physical microphone/ASR accuracy, real iPhone Safari and independent Lab final PASS remain pending. Do not merge to Production without Director approval. Do not turn a failed or untested gate into PASS. S005–S008 programs/data/assets, common Judge, Save, Speech and audio behavior must remain unchanged.
