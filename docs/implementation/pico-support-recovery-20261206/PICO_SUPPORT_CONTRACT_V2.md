# Eigo DE Quest — Pico Support Engine 復元契約 V2（Director最新確定仕様）

Date: 2026-12-06 / Target: Draft PR #64 / Status: CODING AUTHORIZED, QA & DIRECTOR HOLD

## 1. 権限・優先順位と作業範囲

Repository: `kwgkw452-collab/Quest`; Production: `s005-fixed-195-stage-clean-test`（変更・merge禁止）。
Target branch: `fix/pico-speech-controls-20261205` / 開始時固定候補HEAD: `b96192f1a8be400a4fea9578e9caac24ca9d670d`。
本契約はDirectorによる2026-12-06の最新明示指示（「きちんとしたピコサポートエンジンを作って」「ピコサポートを押したときは4ボタン」「契約書を作ってcodexに指示」）を実装可能な条件として固定する。既存復元仕様 `docs/implementation/pico-engine-restore-20261206/RESTORATION_SPEC.md` と既存Manifestを**置換しない**。既存MASTER_SPEC、MASTER_MANIFEST、契約V1、認定記録、LOCK・テスト期待値は不変。衝突がある場合はDirector最新のUI・教育仕様をこの作業の**追加要件**として解釈し、勝手に既存契約やテストを変更しないこと。コード内で対応できない衝突は事実・根拠を提出してHOLD継続。

Reference, working Pico Support: PR #59 SHA `a870dd1ddf49c4513cf5b438f73b879befa67a0f`。
Reference, certified V2 audio-free engine: `c8ec26ecdc9a91961b2d9c7077a44928ad701299`。
Reference, latest previous restore candidate: `b96192f1a8be400a4fea9578e9caac24ca9d670d`。S005–S008の承認済み台本とデータを変更しない。

## 2. 通常Story台詞／Pico Support（4ボタン仕様）

- 通常台詞の初期表示：ゲーム枠内［次へ］［ピコサポート］の**2ボタン**。
- **通常台詞で［ピコサポート］を押した後**：ゲーム枠内［次へ］［英文を見る］［日本語を見る］［もう一度聞く］の**4ボタン**。［次へ］は継続、英日表示切替は当該台詞のみ。不要な5番目の操作、初めからの追加は禁止。
- 音響は凍結中。［もう一度聞く］の既存disabled挙動を維持し、再生処理を追加しない。4個の存在と配置は維持。
- 通常台詞の翻訳表示や既存の進行順序を変えない。

## 3. Communication課題中／Pico Support（2ボタン＋救済）

- ゲーム枠内には左［話す］、右［ピコサポート］の**2ボタンだけ**。発話前・LISTENING中・REJECT／UNKNOWN／no-speech／timeout／permission失敗後も名前と左右位置を維持。認識中は［話す］のみdisabled。問題中の［最初から］ボタンを追加しない。
- **別枠・ゲーム枠の下**に独立した［冒険に戻る］を表示・使用可能にする。ゲーム枠内3ボタンと混同しない。既存の検証ユーティリティ（Restart/Resume）を正式ゲーム内の2ボタンと混同しない。
- 日本語Goalを常時表示。Support 0→1→2→3→3。承認済みヒント原文を使い、REJECT／UNKNOWN／音声認識失敗／再挑戦で現在のSupport段階を保持。次の新規課題では0にリセット。表示用最新結果と保存ヒント段階を混同しない。
- 正答（ACCEPT）は成功画面や追加操作を挟まず、次の**既存Story台詞**へ自動進行。

## 4. ［冒険に戻る］の正式な教育目的と動作

音声認識が人間の発話を認識できない、又は生徒が答えを思いつかないときにも冒険を止めないための**救済スキップ**である。正答・再試行を強要せず、現在のCommunication課題を安全に終了し、その課題の**次の既存Story台詞**へ進める。問題を残して戻す機能ではない。
発話前／LISTENING中／失敗後に押せる。押下時は進行先Story・問題に所有者を結び、古いASR結果・旧ボタン・旧Storyの遅延イベントにより二重進行や別Storyの誤操作を起こさない。
既存`runner.leaveQuestion()` の未正答スキップ意味は正常仕様。無断で`returnToAdventure()`のStory選択画面へ退避させたり、新画面・新Saveを導入しない。

## 5. Graphic、Dialogue、音響

- 通常台詞・Support0：108/720＝15%。Support1〜3・認識結果：140/720＝19.444444…%。
- 1560×720 Graphicを**個別縮小せず**、背景・Dialogueは同じStageとスケールで表示。脚や顔が不必要に隠れないことをPC／モバイル縦横で実画面検証。
- Audio/Voice/Speech API/Judge/Saveの変更禁止。音響研究は別系統、S008以降のStory制作は停止しない。

## 6. 製品変更許可／厳禁

**許可される製品ファイルは3つのみ**：
`prototype/common-engine-v2-audiofree/unified.js`（既存Pico表示、ボタン・操作のライフサイクル修復）、
`prototype/common-engine-v2-audiofree/unified.css`（契約された比例高さ・2ボタン位置に必要な場合のみ）、
`prototype/common-engine-v2-audiofree/unified.html`（既存SRIおよびruntime-lockの正しいdigest更新のみ）。
上記以外の製品変更不可。Story／Graphic／Audio／S001–S004／MASTER／LOCK／旧テスト・期待値／`runner.cjs`／`communication.cjs`／`quest-v2.browser.js`／Productionを変更しない。新エンジン、Story別分岐、force push、LOCK再認定は禁止。

## 7. 契約テスト（PASSを名乗る条件）

PR #64最新HEADを作業開始時に確認。PR #59と今回候補のコード比較結果と原因を示した上で、S005～S008の全42 Communication問でDOM/Chromium検査：
- 通常台詞の2→4ボタン。［英文を見る］［日本語を見る］を実クリック確認。
- Communicationの2ボタン位置と枠下［冒険に戻る］を発話前／中／後、REJECT／UNKNOWN／permission／network／no-speech／timeoutで実操作確認。
- Support1→2→3→3、Goal常時、次問0、認識結果の優先、リトライ、ACCEPT即自動進行。
- 救済押下から**次の正しい既存台詞**に進むことを確認。旧認識結果・旧ボタンで二重進行しない。
- Stage比例108/140、Graphic非縮小、Safe Area、PC/縦横。Save／reload／Story切替。
- 既存テスト・期待値は一切書換えず、既存FAILは理由を明記したHOLDを維持する。追加テストと証拠は**リポジトリ外**に保存する。
- 模擬ASRと実マイクを区別。音声認識可能な実機でのDirector検収は別。実装者CI SUCCESSは独立QA PASSではない。

## 8. 納品・完了判定

Codexはコード修正の最終SHA、差分・変更3ファイルの証明、テストログ・スクリーンショット・実操作の証拠、S005–S008の**固定SHAプレイURL**、残存FAIL/HOLD、独立QAへの固定SHA再検収依頼をPR #64に提出。
Directorと独立QA Labの最終PASS前に「正式完成」と報告しない。ProductionはDirector明示承認まで未統合。
