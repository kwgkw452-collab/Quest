# Mistfang V5 — clean, no save, no S008 link

Origin: PR #61 certified engine SHA c8ec26ecdc9a91961b2d9c7077a44928ad701299.

- Story and browser speech: directly call certified `QuestV2.createRunner` and `QuestV2.createBrowserSpeech`.
- Dialogue frame: reuse untouched `../unified.css` (S005 twoRow/threeRow layout).
- Battle: new reusable module `../monster-battle/monster-battle.mjs`, independent of Mistfang and with no save or browser storage.
- 34 vocabulary terms preserved; "weather" is heading and not counted.
- 4 approved images are linked read-only by fixed GitHub SHA to avoid adding changed assets. No image regeneration.
- Rescue continues to the ending without claiming 3 correct words; the visual sign may be shown to communicate safe passage.
- This is NOT the PR #61 Communication controller: Vocabulary has a separate reusable support bridge. Behavioral parity is a verification target, not an independently certified claim.
- S008 integration is deliberately absent.
- Real microphone, iPhone, and independent QA remain HOLD pending actual verification.
