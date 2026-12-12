# Mistfang V5

Based directly on certified PR #61 commit c8ec26ecdc9a91961b2d9c7077a44928ad701299.

| Certified source | Use |
| --- | --- |
| runner.cjs via quest-v2.browser.js | createRunner and advance play the intro and ending story data |
| speech-browser.cjs via quest-v2.browser.js | createBrowserSpeech handles recognition and cancellation |
| judge.cjs via quest-v2.browser.js | normalize and judge evaluate the current list of eligible words |
| communication.cjs via a generated direct export | createCommunication handles hints, listening, failure/recognized text, and cancellation |
| unified.js via build.cjs | byte-for-byte renderer functions paintQuestion and paintDialogueLine, with battle actions bound by the adapter |
| unified.html and unified.css | exact stage markup extracted by build.cjs and existing stylesheet loaded directly |

The build bridge is necessary because the certified browser bundle does not export createCommunication or the UI renderers. The adapter creates a vocabulary prompt at runtime, with no Communication steps in the Story pack. The shared battle module owns the distinct-word Set and end outcome, leaves recognition and hint behavior to the certified controller, and makes no writes to storage. The restart button and page reload both start at Morning Garden. Successful completion and rescue are separate endings. Rescue keeps the actual number of accepted words. The four unaltered PR #50 PNGs and the original 34-word list are the only imported Mistfang assets. The category label “weather” is excluded from valid responses. The art fits above the active dialogue strip, leaving side margins.

Tests use simulated recognition. No actual microphone, physical iPhone or Production deployment was verified by these tests.
