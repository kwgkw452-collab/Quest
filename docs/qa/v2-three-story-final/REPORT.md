# S005–S007 共通V2 通し検査（制作側実測）

開始HEAD: eca03042114d09d824d09ef538b3bfb45b81ed03。2026-12-02 JST。

今回の完成条件は3話が同じ共通V2で動くこと。Monster拡張は対象外。

## 修正

新設full-story-browser.pyが非表示の#logをinner_text()で読み、空文字を取得していた。CI/ローカルともS005最初のCommunicationでstate={}として停止を再現。text_content()に変更し、DOMログを正しく読む。実エンジン、Story、Graphic、Judge期待値は修正していない。

検査には各問Support1→2→3→3、次問初期化、Goal維持、承認済みhint原文（既存ピコ表示プレフィックスを含む）照合、全台詞数、全Scene画像decode、全問ACCEPTの確認と任意JSON出力を追加。期待値は既存の正式Story Packageから取得し変更なし。

## 実測

同じunified.htmlと共通bundleを390×844 Chromiumで操作。認識入力だけmockし、実runner/Judge/UI/Graphicを実行。

- S005: 141台詞・12問・終端PASS。
- S006: 59台詞・10問・文書16ページ・終端PASS。
- S007: 112台詞・10問・終端PASS。
- 全32問: modelEn回答でACCEPT、Support進行と次問リセットPASS。pageerrorなし。
- 全Scene背景の表示指定と画像decode成功。Graphic美術/Safe Areaの判定ではない。

結果はresults.json、ログはbrowser.log、今回変更していない共通実行コードのハッシュはruntime-hashes.json。旧Save247地点・切り戻し、Pico独立QA PASSは継承し、既存CIのSave/Support回帰を実行する。独立QA三値期待値の変更なし。

## 再現

Playwright/Chromium環境でrepository rootから:

`FULL_STORY_RESULTS=/tmp/three-stories.json python prototype/common-engine-v2-audiofree/full-story-browser.py`

既存unified-browser-smoke.py末尾から同じ検査をCI実行する。

## QA依頼範囲

最終SHAでS005/S006/S007が同一共通V2で終端まで正常に動くことだけを最終判定依頼する。既存独立QA PASSを継承し、不要な再検査や完成条件の追加はしない。実機iPhone/実マイクは今回未実施で、Chromiumでのmock認識検査とは区別する。制作側成功は独立QA最終PASSではない。Production変更・mergeなし、Draft維持。
