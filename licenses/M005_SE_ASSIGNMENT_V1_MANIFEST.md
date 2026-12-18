# m005 SE assignment V1 — 2026-11-04

## 適用範囲

SE素材とm005の既存設定のみ調整。共通Battle Engine / Audio Manager / Speech /
Recognition / BGM / Duck / Restore / m001〜m004 / S005 / Graphic / UI / CSSは変更0。
HTMLはSEデータのcache queryのみ更新。

## 調査と割り当て

| 場面 | key | path | 状態 |
|---|---|---|---|
| 登場 | monsterWarningReveal | audio/se/se_monster_warning_reveal_v1.mp3 | 既存汎用Creature Revealを暫定維持。ライオン音ではない |
| 1語正解 | m005HitPurify | audio/se/se_m005_hit_purify_v1.wav | 新しい複合素材、既存hitSe設定で再生 |
| 2語正解 | m005HitPurify | audio/se/se_m005_hit_purify_v1.wav | 同上 |
| 3語正解 | battlePurify | audio/se/se_battle_purify_v1.mp3 | 既存共通浄化音をcompletionSeに割当、1回のみ |
| CATEGORY_OUT / UNKNOWN | なし | なし | 既存経路にRetry SEの設定・呼び出しなし。未適用 |

m002登場はmonsterWarningTensePiano / audio/se/se_monster_warning_tense_piano_v1.mp3。
m005の現行登場音とはkey・ファイル・SHA-256が異なる。
m002の1・2語目は共通battleHitのみ。m005はその音に短い浄化音を加えた複合素材。
m004は固有m004RecoveryMagicとm004CompletionFanfareを使用するが、m005へ流用しない。
Kong / Pico / Zephyrの固有音も流用しない。

m005.battle.hitSe: m005HitPurify、hitSeVolume: 0.80。
m005.battle.completionSe: battlePurify、completionSeVolume: 0.70。
m005.battle.playPurifySe: falseで自動浄化音との二重再生を防ぐ。
既存ManagerはcompletionSe指定時、最終回答でhitSeを鳴らさずcompletionSeを鳴らす。
共通Managerの再生ロジックは一切変更していない。

## 新しい複合素材

se_m005_hit_purify_v1.wav: stereo PCM 16-bit / 48kHz / 1.370秒。

1. 共通se_battle_hit_v1.mp3をPCMへデコードした全区間0.570秒を維持。
2. 共通se_battle_purify_v1.mp3の0.200〜1.000秒を抽出。
3. 浄化区間のみgain 0.50、fade-in 20ms / fade-out 120ms。
4. 2区間を順に連結。追加合成・生成モデル・別Monster素材なし。
5. peak 11089 / 32767、無音・デジタルクリッピングなし。

既存MP3は変更0。CoreAudio afconvertで一時PCMへ変換し、PCM編集で作成。

出典は既存licenses/SE_PACK_V1_MANIFEST.mdを継承:

- Combat Impact — Universfield / Pixabay ID 276688。既存共通hit用短縮素材を再利用。
- Magic Spell — Universfield / Pixabay ID 278824。既存共通浄化素材を短縮。
- ライセンス: Pixabay Content License（既存素材記録に基づく。今回の新規ダウンロードなし）。

SHA-256:

- se_battle_hit_v1.mp3: dde0a27df9c3feb4fd16adf8b2577e73ccbd7bdbd64b8ff9f173bfc606c132db
- se_battle_purify_v1.mp3: dcdafc35803d41565022cf6c2c1d664e8d62ae47ec97c6d929492ce929f9824d
- se_m005_hit_purify_v1.wav: 452bcd3dd8b32d6e03b9a5d8aab1473c39a8ae506a2451b568309130f28899cb

## 不足・未適用

1. ライオン系登場SE。現行SE registryとworkspaceの音源basenameを確認したが、
   ライオン・咆哮系の素材なし。短く、親しみやすく、少し迫力のあるライオンSEを
   別途用意する対象。現行汎用音をライオン系として扱わない。
2. CATEGORY_OUT / UNKNOWN用Retry音。素材registryにRetry音なし。
   分類feedbackとDialog/Pico経路にRetry SE呼び出し・設定口もない。
   素材と割り当てだけでは接続できないため、共通Engine変更禁止を守り未適用。
   m005専用ラッパーやfeedback副作用による回避実装は行っていない。

したがってSE演出仕様の全項目が完了したわけではない。

## 検証

m005-se-assignment.test.jsで実データregistryと既存共通Managerを使用。
登場 → CATEGORY_OUT → UNKNOWN → dog → duplicate dogs → cat → snakeの順で、
音声呼び出しが登場1回・複合正解音2回・浄化音1回となることを検証。
3語終了と4段階画像を維持。PCM形式・長さ・peak・原本ハッシュも検証。
AudioManagerはスタブ化した再生要求の検証であり、実マイク通し確認や聴感評価ではない。

関連Battle・SE回帰の結果とcommit SHAは最終回答に記載。

実行結果: 以下7本PASS。

- m005-se-assignment.test.js
- m005-battle.test.js
- m005-support-ui.test.js
- m005-graphic-lock.test.js
- monster-battle-legacy-differential.test.js（m001〜m004、16シナリオ一致）
- m004-final-sound-integration-v1.test.js
- audio-foundation-v1.test.js（23 checks）

## 変更ファイル

- audio/se/se_m005_hit_purify_v1.wav
- data/audio.js（新素材のSE/asset登録のみ）
- data/m005.js（既存hitSe/completionSe/playPurifySe設定のみ）
- index.html / dev.html（data/audio.js・data/m005.jsのcache queryのみ）
- tests/m005-se-assignment.test.js
- licenses/M005_SE_ASSIGNMENT_V1_MANIFEST.md
