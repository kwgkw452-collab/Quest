# Mistfang — new Story and three-weather-word Battle

New implementation for Issue #76, based on certified PR #61 `c8ec26ecdc9a91961b2d9c7077a44928ad701299`. Draft / independent QA HOLD. Production merging is prohibited.

Open this directory's `index.html` from the immutable GitHub commit HTTPS preview. Native microphone recognition starts only after pressing 話す. First visit begins at Morning Garden; later visits resume this browser's Mistfang progress. After the two Ending lines, S008へ進む opens the pinned existing S008 player. Existing S008 Save is preserved with `?resume=1`; a fresh browser starts at its first line.

## Reuse boundary

- No PR #50 code, state or progress logic is copied or imported.
- The four existing PNGs alone are reused byte-for-byte from `a04c4e7768e62d633bc813bab12535b74d896ced`. `MANIFEST.json` records source paths, dimensions, SHA256 and Git blob IDs. No art is generated, converted or redrawn.
- The original34 words are copied only from the declarative `WORDS` literal. All34 are weather/sky/temperature/moisture words in the exercise context; none is removed and no outside word is added. `vocabulary.json` is the complete source list.
- PR61 Runner, normalizer and browser SpeechRecognition are reused. DialogManager and PicoSupportController are the existing certified root files. The common runtime bundle is byte-locked and loaded with SRI. No common code or S005–S008 data/Graphic is modified.
- New `story.json` uses a private S900 envelope only because certified schema1 requires an S-number. It is not added to the shared Story catalog and is never displayed as a curriculum Story number.

## Rules and persistence

Any3 different words from the source list clear the Battle. Case/punctuation normalize through the certified normalizer; repeat answers do not count. Wrong words and recognition failures do not advance. Count0/1/2/3 selects original Graphic1/2/3/4. Graphic4 shows the clear valley and Long River Village sign, followed by Mistfang's and Pico's required Ending lines.

Mistfang alone owns a separate append-only ledger under `quest.mistfang.fresh-v1.`. Each line acknowledgement and accepted canonical word has its own fact key. No old Mistfang Save is read, and no common Save key is written. Chrome Web Locks serialize validation and writes across tabs. Every action re-reads current facts under the lock, so stale Next actions cannot skip lines, duplicate/concurrent words cannot overwrite progress, and a fourth answer cannot be added after clear. Views derive only from committed facts. Recognition state is not saved; reloading returns to a ready microphone. Late results are cancelled/invalidated when the Battle has already cleared in another tab.

No reset/deletion is performed automatically. A fresh browser profile can be used to replay from the beginning. Incompatible future Story/ledger changes must use a new explicit namespace; silent migration of old PR50 state is not supported.

## Display and audio

The whole approved image uses object-fit:contain. Dialogue is below the image, so no subject or sign is covered by controls. The layout fits both landscape and narrow portrait Chrome viewports. Existing Pico English/Japanese controls are reused without modification. Voice/Audio remain frozen; replay stays disabled without a Voice controller. No paid service or external Judge is introduced.

## Build and test

```sh
node prototype/common-engine-v2-audiofree/mistfang-v1/build.cjs
node --test prototype/common-engine-v2-audiofree/mistfang-v1/session.test.cjs
CHROME_EXECUTABLE=/path/to/chrome MISTFANG_EVIDENCE=/tmp/mistfang-proof python prototype/common-engine-v2-audiofree/mistfang-v1/browser.py
```

For the immutable deployed page, set `MISTFANG_URL` to its full HTTPS URL and `MISTFANG_LABEL=https`. The browser test uses actual Story controls, real storage/Web Locks and actual images, mocks native recognition with result→end events, and does not inject a game cursor. It verifies all required dialogue, all four stages, wrong/duplicate/error attempts, recognition interrupted by reload, Ending reload, two real tabs and actual S008 navigation. The quota-error subcase deliberately faults Storage.setItem, verifies no progress change, restores it, and retries the same Next.

Physical microphone quality, real iPhone Safari and final independent QA certification remain unverified. Tests do not constitute Director approval.
