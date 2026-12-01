# QA61-01 / 実Monster Bridge 限定是正

開始HEAD da0281118795a4c819b0179f554998156cf7e372。Production/Pico/旧Save/Judge/Story/Graphicの実装は変更なし。

## QA61-01

COMMON_ENGINE_V2_UI_SPEC_V1_LOCK.mdの先頭へ優先追補を追加。旧V1承認記録は歴史資料として全て保持し、§2/4/5/7/8の矛盾よりIssue58とa870dd1の承認仕様が優先される。通常Story台詞とCommunicationを分離し、通常108px/2行、Communication Support/feedback140px/3行、常時白Goal・近接黄色Support・横一列左寄せ、英単語入りSupport1、1→2→3→3、正解後直接進行を固定。文書conformance testを既存Node CIへ追加。文書修正はMonster実装と分離したcommit（GitHub f3100df2e8dbc0ec8150707d19ed9652ee82abfb）。

## 実装した接続範囲

- 対象は正式m002 Number Monster。正式data/monsters.js、data/questions.js、data/word-dictionaries.js、MonsterBattleData、MonsterBattleManager、SaveManagerを変更せずブラウザで実行。
- createLegacyMonsterBridge.run(runner,'m002')でREADY状態の実V2 runnerと接続。旧管理器の完了後に同じrunner.advance()で次の台詞へ。途中でcaller cursorが変われば古い結果で進めない。origin/sourceチェック。
- 検証経路 legacy-monster-demo.html?monster=m002。既存S005〜S007へBattle命令を追加していない。Story scaffoldは既存fixture.jsonを使うがMonster本体/正誤/重複/必要正答数/Graphic段階は正式m002と実管理器。
- 既存辞書でwrong→誤答、one→正解、1→重複、two/three→3種類正解。failureCount2、hitCount3、COMPLETEを実測。
- 正式待機時間（intro/reaction/purify等）を維持し、normal/reaction/purify/smileの実画像decodeを確認。音響スクリプトはロードしない。iframe内の凍結ポートのみsilent。既存Audio/Voiceコード/仕様には触れない。
- 既存SaveManagerでbestiary.discovered/defeated・encounterCount/defeatCountを記録。host内storageだけ独立namespaceへ委譲し、Production旧Save keyを汚染しない。
- 完了reloadでは保存済み結果を戻し、再討伐・報酬の二重計上を防止。認識中断ではV2 cursorを進めず、古い認識応答を処理しない。途中checkpointはacceptedAnswers/失敗数を保持する。

## 正直な残存HOLD

1. 途中進捗の復元：既存管理器はprivateなactive状態を復元するAPIを公開していない。進捗のある再読込はcheckpointを保持してHOLD表示し、勝手なリセット・accepted再演・失敗数の改変をしない。完全な途中復帰は未実装で、承認されたresume契約が必要。
2. m001/m003/m004：この接続の検収対象外、startは拒否。Camp/複層Graphic/個別完了経路を未検証のまま有効化しない。
3. 非音響Effectアニメーション（shake等）の完全な移植は対象外。管理器の段階・待機・実画像は検査したが、専用CSSエフェクトの完全同等性はHOLD。
4. 報酬は現行m002が実際に行うSaveManagerの討伐/図鑑記録のみ。別item/currency報酬を発明しない。追加報酬仕様が必要なら別途HOLD。
5. 正式StoryへのBattle配置、実機iPhone、全32問三値独立corpus、Graphic美術/Safe AreaはLab/Directorの既存HOLDを維持。

## テストとCI

legacy-monster-browser.pyはmock認識入力だけを使い、実m002管理器・データ・辞書・SaveManagerとV2 runnerをChromiumで実行する。合成Monster実装は使用しない。誤答・重複・3種類正答・実Graphic decode・浄化・V2次台詞・旧Save隔離・完了reload二重計上防止・途中進捗保護HOLD・無応答マイク中断を検査。既存unified-browser-smoke.pyの末尾からCIで実行。

Nodeでは文書conformanceと、bridgeの未対応ID/多重起動拒否、origin偽装、V2 cursorの世代不一致、中断で非進行を検査。既存Pico/旧Save/Judgeは影響範囲の回帰のみで作り直さない。

## QA依頼範囲

QA61-01の優先文書・歴史保存・矛盾防止を限定再検収。Monsterは上記m002接続の新規差分のみを実管理器と比較して検収し、途中復帰等の未実装HOLDを実装済みPASSへ読み替えない。最終QA PASSを制作側が代行しない。Production merge禁止、PR61 Draft継続。

## 反映経路

MacのGit pushは既存認証情報の失効でAuthentication failedとなった。利用可能な既存GitHub接続APIで同一treeを検証してcommit/ref更新する。新しい有料サービスや認証情報の取得・権限変更は行わない。
