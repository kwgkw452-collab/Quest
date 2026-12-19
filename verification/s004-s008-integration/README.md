# 004終盤から008終幕の通し接続（作業中 / HOLD）

この下書きは008までの検収用ではない。現時点の作業範囲は、元の音声設定を使う004「サキの旅立ち」から、既存処理を活用してキャンプ → 朝 → 顔パーツバトル → 旧ランタイムの005まで。004最後の一台詞への直リンクではなく「サキの旅立ち」の冒頭から。Production、認定PR #61、正式Story・音声・画像・エンジンのファイルは未変更。検証ページは本番と別の開発セーブを使用する。

従来の試験ページが無効化していたBGM・効果音・音声再生を止めない。元の顔パーツバトルの末尾にあるキャンプ・朝を重複させず、接続専用の登録でバトルの前に既存のキャンプ演出と朝を実行する。キャンプの文は、戦闘前に「顔を取り戻した」と言わない中立の遷移文を使用する。元の物語本文とバトル本体のファイルは変更していない。

## 残りの接続（検収公開をブロック）

- 共通V2の005への接続・進行とセーブ受け渡し。旧ランタイムの005だけで完了扱いにしない。
- 005完了後、キャンプ → 朝 → 百獣のキメラ → 006。キメラの正式なプレイ実装を未確認。図鑑候補で代用しない。
- 006完了後、キャンプ → 朝 → バーディ候補 → 007。承認済み素材と007への正式対応・読込確認が必要。暫定IDを正式採番しない。
- 007完了後、キャンプ → 朝 → ミストファング → 008終幕。既存バトルとStoryを同じ進行操作で接続する。
- 単話起動や仮のバトルは検収に使わない。固定SHAの1本のURLで、004の原音声と演出、各接続、実マイク・各端末の状態を分けて報告する。独立QA最終PASS・Director承認前の本番統合は禁止。


## Draft increment: Chimera → S006

The isolated **legacy** pilot now continues after Ben through the existing camp and morning mechanics, the recovered m005 Chimera, and the legacy S006 story. The user-supplied original is c4b6808d95ea8ed42ce0463650ad2e89515a11d5. Its four battle images, character source, vocabulary and SFX are original. The original battle/data source is scoped to m005 only to preserve its verdicts and Pico handling; other monsters keep their current runtime. Birdie's existing prototype files are untouched and not loaded here. The canonical legacy/shared engine files and Production are not modified.

Node coverage drives Chimera with simulated recognition and tests distinct verdicts, aliases, sprites, sound triggers, Pico, rescue, and the registered S005→camp→morning→m005→S006 order. Existing Chrome CI checks only original voiced S004 startup. This pilot does **not** prove end-to-end play, S005→S006 in the approved common V2 player, or S007/S008 connections. Do not distribute as the S004–S008 validation link.
