# Mistfang Vocabulary Battle

QA entry: `prototype/common-engine-v2-audiofree/mistfang/index.html`. The preview uses the existing QuestV2 runner and browser SpeechRecognition.

The 34-word Director vocabulary list and existing milestones are retained. Correct attempts 0–10, 11–21, 22–33 and 34 select stages 1–4 respectively. Incorrect attempts retain the current stage. On completion, the existing runner advances through the ending to its end event.

Stages 1–3 retain the PNGs from the previous PR head. Stage 4 uses the Director's 2026-12-02 `image(1).webp` with the “Long River Village” sign. Its source SHA-256 is `04f81dc8a559e8c361406f35c5143496680dcb3dbdcf5c80627fb88f86b5ee1e`. It was scaled proportionally from 1846×852 to 1560×720 and encoded as PNG. The wide view reserves the bottom 108 art pixels for Dialogue. The narrow view displays Dialogue below the full image.

Chromium uses simulated recognition and checks a wrong answer, all 34 correct answers, every stage's decoded graphic, the Dialogue boundary and the end event. Screenshots are attached to the Actions run. Physical speech recognition, independent QA and Director's Production approval remain pending.

## 本編プレイ

`../journey.html?story=S007` でS007を始め、完了時の「村へ向かう」からMistfangに遭遇する。`battle.html` はMistfangからの直接入口。浄化後の会話を読み終えてからS008へ進む。発話にはブラウザーのマイク許可が必要。音声合成・効果音の追加はない。

フルーツ・数字・季節の既存Battleの「遭遇と導入 → 挑戦する → 話す／中断 → 浄化Graphic → 終了会話」の流れを踏襲。認定V2のDialogue・進行・認識を利用し、Mistfangの34語・保存形式・4画像は既存のBattle実装を共有する。共通V2・S007/S008本文は変更しない。

冒頭・浄化後の英日台詞は、既存実装で確認できた浄化台詞と村名を残し、それ以外はPM指示に基づく中1向け暫定文。Directorプレイ検収の対象とする。Chromiumでは実ゲーム画面を使い、マイク結果のみ模擬してS007全体、失敗と34語、11・22語での再開、4段階、終了会話、S008到着を通す。
