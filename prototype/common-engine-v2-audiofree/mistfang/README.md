# Mistfang Vocabulary Battle

QA entry: `prototype/common-engine-v2-audiofree/mistfang/index.html`. The preview uses the existing QuestV2 runner and browser SpeechRecognition.

The 34-word Director vocabulary list and existing milestones are retained. Correct attempts 0–10, 11–21, 22–33 and 34 select stages 1–4 respectively. Incorrect attempts retain the current stage. On completion, the existing runner advances through the ending to its end event.

Stages 1–3 retain the PNGs from the previous PR head. Stage 4 uses the Director's 2026-12-02 `image(1).webp` with the “Long River Village” sign. Its source SHA-256 is `04f81dc8a559e8c361406f35c5143496680dcb3dbdcf5c80627fb88f86b5ee1e`. It was scaled proportionally from 1846×852 to 1560×720 and encoded as PNG. The wide view reserves the bottom 108 art pixels for Dialogue. The narrow view displays Dialogue below the full image.

Chromium uses simulated recognition and checks a wrong answer, all 34 correct answers, every stage's decoded graphic, the Dialogue boundary and the end event. Screenshots are attached to the Actions run. Physical speech recognition, independent QA and Director's Production approval remain pending.
