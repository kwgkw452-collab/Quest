# m005 正式Graphic LOCK — 採用済み

2026-11-03。「画像はこれで」とユーザーが添付した画像を正式Character Sourceとして採用。
再生成・加工を一切行わず、添付ファイルをそのままコピーした。
以前の生成画像は履歴として保持するが、m005の実行参照からは外した。

2026-11-04更新: ユーザー提供ZIPの4段階画像を無加工で適用。正式Sourceは変更0。

## 1. 正式Graphic保存path

images/monsters/m005/m005_character_source_locked.png

添付元: codex-clipboard-9a060d83-9b69-4c88-9c7a-6920e3e02de2.png
1254×1254、RGB PNG。白背景を含め原本維持。透過加工なし。

SHA-256:
7ceb6e89df8b86be67b01f745b03591d8c463aaf68981e226a5fc1379c8814dc

## 2. Graphic LOCK確認

正面向き、立ち姿、黄金色のライオン系キメラ、大きな角、蛇の尾。
正式Sourceは再生成禁止、別Graphicへの置換禁止。
キャラクター造形・向き・姿勢・角の形状を変更しない。
蛇の尾を削除せず、位置や造形を大幅に変えない。
羊の顔・羽・アルファベット・キラキラ等の余計な装飾を追加しない。
今回承認された蛇の顔も添付どおり維持し、過去の別案へ戻さない。

## 3. 4段階Graphic構成

| 正解数 | state | 静止画像 |
|---|---|---|
| 0 | normal | images/monsters/m005/m005_chimera_stage_0.png |
| 1 | calm | images/monsters/m005/m005_chimera_stage_1.png |
| 2 | peaceful | images/monsters/m005/m005_chimera_stage_2.png |
| 3・浄化完了 | defeated | images/monsters/m005/m005_chimera_stage_3.png |

4つの進行stateに、m005_chimera_4stages_preview.zip内の同名PNGを接続。
4枚とも543×724、RGBA PNG。ZIP内ファイルと保存ファイルのSHA-256一致。
正式Sourceと各段階画像を別ファイルとして管理し、正式Sourceは上記ハッシュを維持。
追加生成・加工は行わず、ユーザーが提供した各画像の表情・演出をそのまま使用。
正解時の既存flashエフェクトと3語終了処理は変更0。
関連テストと原本一致検証は下記に記録。

## 4. 2026-11-04 Graphic Apply変更ファイル

- images/monsters/m005/m005_chimera_stage_0.png
- images/monsters/m005/m005_chimera_stage_1.png
- images/monsters/m005/m005_chimera_stage_2.png
- images/monsters/m005/m005_chimera_stage_3.png
- data/m005.js: graphic pathのみ変更（正解エフェクト・判定・設定は維持）
- index.html / dev.html: m005データのcache queryのみ更新
- tests/m005-battle.test.js: 4つの画像pathの実在と分離を確認
- tests/m005-graphic-lock.test.js: 正式Source保全、提供PNGの原本一致・順序・寸法を確認
- docs/M005_GRAPHIC_LOCK.md: 適用内容を更新
- docs/M005_IMPLEMENTATION.md: 最新画像参照についての記録を更新

正式Source、Monster Battle Manager、UI/CSS、Audio、Speech、Storyは変更0。
4段階PNGはすべて同じ543×724のため、既存クラスで縦横比・表示位置を維持する。
実画面Stage 0で縦横比3:4、表示枠307.78×410.39（1280×720画面）を確認。
余分な引き伸ばし・表示枠での切取りなし。4枚の原画は個別に目視確認。
実マイクによる4段階の通し確認は未実施。段階切替・終了は統合テストで確認。

## 5. ACCEPT辞書

animals.mammals-reptiles.v1（data/m005-vocabulary.js、今回変更0）。

dog, cat, rabbit, horse, cow, pig, sheep, goat, monkey, bear, lion, tiger,
elephant, giraffe, zebra, hippo/hippopotamus, rhino/rhinoceros, fox, wolf,
deer, weasel, raccoon dog, raccoon, squirrel, flying squirrel,
snake, lizard, turtle, tortoise, crocodile, alligator, chameleon。

単複・大小文字・自然な短文に対応。同義語は同じcanonicalへ統合。
既存acceptedAnswersで重複を除外し、異なる3語で終了。

## 6. CATEGORY_OUT辞書

animals.category-out.v1（data/m005-vocabulary.js、今回変更0）。

bird, eagle, owl, duck, chicken, crow, swan, parrot, penguin, sparrow,
pigeon, ostrich, fish, shark, tuna, salmon, goldfish, trout, eel, ray,
seahorse, frog, toad, salamander, newt, octopus, squid, crab, shrimp,
jellyfish, lobster, butterfly, ant, bee, spider（単複・別名を含む）。

表示: 「ほ乳類か、は虫類のなかまを言ってね！」。
加点・画像進行・Battle終了・Support段階進行なしで再発話可能。

## 7. UNKNOWN処理

両辞書にない発話は「ごめんね、ピコの辞書にはないみたい。」と表示。
加点・画像進行・Battle終了・Support段階進行なしで再発話可能。
CATEGORY_OUTとは別分類。今回の判定処理変更0。

## 8. Pico Support再利用

既存MonsterBattleManager → PicoSupportController.present/dismissを使用。
データ指定の動物ヒントと例示を既存の日本語／英文表示切替で提示。
m005専用Engine/Runtime/Controller/Support Engineはなし。

## 9. 共通Manager変更箇所

今回は変更0。既存の任意設定answerClassification / hitGraphics / picoSupportを利用。
従来の最小拡張についてはM005_IMPLEMENTATION.mdを参照。
共通Managerにm005専用分岐はない。

## 10. 検証結果

- m005-graphic-lock.test.js: PASS（原本のSHA-256、4段階のZIP原本一致・参照順・画像寸法）
- m005-vocabulary.test.js: PASS（830 assertions）
- m005-battle.test.js: PASS（3語終了、4state進行、重複、分類、再発話）
- m005-support-ui.test.js: PASS（既存Support操作で無加点・段階不変）
- monster-battle-legacy-differential.test.js: PASS（m001〜m004、変更前との16シナリオ一致）

実画面のDirect起動とStage 0画像の表示を確認。
実マイクを使った通し認識は未実施。認識結果を用いる既存統合テストで確認。

## 11. 変更0確認

Audio / Speech / Recognition / UIコンポーネント / CSS / Story / S005 /
共通Manager / Save / Camp / Morningの変更0。
HTMLはデータscriptのキャッシュ版のみ変更。
m001〜m004のデータ・実効仕様も変更0。

## 12. commit SHA

今回の提出時の最終回答に記載。

## 13. Direct m005確認URL

http://127.0.0.1:8765/dev.html?jump=M005

ローカル確認用。公開先へのpush/deployは行っていない。
