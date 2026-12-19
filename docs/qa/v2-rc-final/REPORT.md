# V2非音響RC 残余検証・独立QA引継ぎ

開始HEAD a870dd1ddf49c4513cf5b438f73b879befa67a0f。PR61をそのまま継承し再統合なし。Production70706cfa8dd7efd404b1fb45ef2ec9254e82ca4f。Pico独立QA PASSを取り消し／再設計しない。実装の変更なし、検査スクリプトとCIへのNode回帰接続を追加。

## 結果

- 旧Save：S005/S006/S007の全247cursorでsource対応map変換、次の実イベントへの再開、V2保存形式のreload、他Storyとの分離、旧bytes保持、既存SaveManagerでのrollback読込・inventory保持を検査して成功。対応mapはgenerate-legacy-cursors.cjs --checkで旧StoryCompiler全命令と照合。Chromiumでも全247cursorの起動・reload・旧bytes保持に成功。各cursor以降のStory全suffixを再完走したという意味ではない。
- Graphic：正式48参照を列挙、PNG実在・decode確認、4幅192観測。188安定表示、4観測（同じS005 scene04/index16）は直後の背景命令により別画像へ置換。削除や画像再生成をしていない。17参照は1560x720以外でありcoverによるcrop量をgraphics.jsonへ記録。寸法だけで仕様違反とは断定しない。下部Safe Areaの重要被写体・全Sceneの美術的目視認定は独立QA REVIEW_REQUIRED。390px全参照の画面画像を同梱。
- Judge：既存Node全スイート189エントリ成功（globによる既存テストの重複実行を含むため独立case数とはしない）。既存QA35/QA38、全32問のmodel ACCEPT・宣言済み除外等は成功。RC内に正式な独立QA全32問ACCEPT/REJECT/UNKNOWNコーパスを特定できていない。制作側のrule/modelや既存テストを独立期待値と偽称せず、全三値の正式最終判定はHOLD。期待値を変更していない。
- Monster：既存実MonsterBattleManager、Template、m002 Number Monsterの非音響テストを実行し成功。V2共通fixtureのVocabulary Battle回帰も既存スイートで成功。しかし現行S005〜S007 packにbattle step/定義がなく、V2 bundleはVocabularyBattleを直接使用し、正式Monster管理器への接続アダプタは未実装。実Monster接続完了とは認定しない。Storyへbattleを無断挿入したり、正式Monsterの辞書・camp・最終選択等の仕様を省略した新実装を作っていない。接続の正式対象・非音響契約の確定と独立QAが必要。

## 検査の追加

rc-all-cursors.cjsを新Node回帰から実行し、247cursor/48参照の欠落を既存CIで検出する。rc-save-browser.py、rc-graphics-browser.pyはローカルPlaywrightで実行、全結果JSONと画面を保存。Graphicで連続背景のstable表示を待つ旧検査方法はtimeoutしたため、表示とdecodeを分け、置換された参照をPASSに偽装せず記録した。

Pico/ui/communication/runner/Judge/Save/Monster/Speech実装、Story、Graphics、S001〜S004、Audio/Voiceは変更していない。唯一の既存ファイル差分はruntime.test.cjsの新RC検査require。追加有料サービスなし。

## 独立QAへの依頼

この固定候補とcoverage.json、save-browser.json、graphics.json、全48枚の390px画面、Node/旧Monsterログを使い、V2非音響の最終PASS/FAIL/HOLDを判断してください。Picoは既存PASS継承として回帰確認だけ。Graphic safe-area/cropと連続背景、全保存地点の旧互換、正式Judge独立コーパス、実Monster接続を分けて判定してください。実Monster未接続・独立Judgeコーパス不足を制作PASSで埋めないでください。

## 残存HOLD

1. 実Monster管理器のV2接続は未実装。正式対象と既存仕様を保った接続契約の確定が必要。
2. 独立管理の32問三値コーパス未特定。Labの期待値による再検証が必要。
3. Graphicの重要被写体Safe Area・cropの正式目視認定（画像は変更禁止）。
4. iPhone実機のSafari/マイク/Safe Area。
5. 独立QA最終判定とDirector統合承認。

したがってV2正式完成ではなく「検査拡充・検収HOLD」。Productionへのmerge禁止。音響凍結は継続。
