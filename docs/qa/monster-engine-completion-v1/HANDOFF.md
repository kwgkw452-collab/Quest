# Monster Battle Engine completion V1 — independent QA handoff

Starting PR81 HEAD: ff580124bb5998b2cce257eb907dbc4d4b7dd05d. Continue the same branch. Production / PR61 / S005–S008 / common Pico implementation untouched. No Mistfang implementation or S008 link.

## Acceptance mapping

| Requirement | Implementation / evidence |
|---|---|
| Story to Battle | Immutable certified PR61 Runner fixture ends; host starts independent Battle; event log records both |
| One common Pico | Exact existing createPicoSupport/createView; actual loaded source SHA256 recorded; source files unchanged |
| Story 2→4, Battle 2+rescue | Browser actual buttons, Story language switching, disabled replay, no deprecated stop button |
| Weather hints | Existing weather-hints.js unchanged; 1→2→3→3; Japanese/Japanese/English; example validated against vocabulary |
| Vocabulary / Graphics | Whole-word match, wrong/duplicate no increment, rain/sunny/cloudy => 0→1→2→3, terminal after third |
| Recognition | Real shared Speech adapter with mocked SpeechRecognition; listening disabled, denial/no-speech/timeout/cancel handled; domain deferred-result/throw tests |
| Rescue | Click in ready/wrong/support/listening; count remains 0; Story continues and reaches fixture end; delayed final ignored |
| Reload / storage | Real reload returns to first line and count0; storage remains empty; static protection test rejects new storage/locks |
| Mobile | 1560×720,1280×720,844×390,390×844,375×667: actual screenshots, text overflow, control rect/hit target, wheel down/up |

Local contract tests: 21/21 PASS (15 Monster + 6 existing Pico engine contract). Existing combined common/Pico/S008 Node suite: 310/312 PASS, TWO PRE-EXISTING FAILURES below. Browser evidence and final CI links are attached to PR81 after publication. No test expectation was relaxed; existing Story four-button test title was updated to reflect Director approval without changing assertions.

## Existing FAIL — do not repair by changing protected content

At starting ff580124, GitHub Actions already failed:
- Independent Pico API run 49087057437, host-contract job150995318110.
- Common V2 rebuild run49087057444, domain-and-policy job150994864512.

The two failure names (also reproduced locally after this change):
1. `domain runner/Judge/Speech/Save/Vocabulary and all authored data remain unchanged from latest PR72`
2. `frozen Story/Judge/Save/Audio and current S008 19 Graphics are byte-identical to the chosen source`

They compare the already-existing S008 story.json against earlier fixed source SHAs and find authored line / Q06–Q08 differences. This work changes NO S008 file or baseline/expectation. The Monster protection test compares all existing common programs, Pico implementation/CSS, engine/data/assets/audio to starting ff580124 and passes. Existing FAIL remains a separately owned HOLD, not a Monster PASS and not a reason to alter approved Story content.

## Independent checks still required

Real microphone permissions/recognition in Chrome, physical iPhone Safari, Director visual acceptance and independent QA final PASS. Generic stage cards validate engine stage output only; actual Monster-specific artwork/Story integration is a later approved task. No Production merge.

## Delivery validation correction

First 7f4ba43 browser CI stalled while loading the external certified script from raw.githack (no domain assertion failure). The fixture now references the same immutable c8ec26 bundle via jsDelivr. The retrieved bytes match SHA256 `52687b9f948d6b5b3d70389a2b59a924ce0af832ef3c194f7c4ab33870a50cbd` exactly. No Story Engine code changed. HTTPS testing also performs the CDN’s visible initial “Open the page” consent click; it does not inject or bypass game state.

## Recognition launch race regression

A new test reproduced immediate speak→skip before the queued recognizer call: call count was1 when0 was required. The session now checks the epoch before launching recognition as well as before consuming its result. The test now passes; rescue cannot open a microphone after leaving the Battle. This changes only Monster speech-session lifecycle, not the Speech API.
