# S008 独立QA引き継ぎ

基準は非音響V2の認定コミット `c8ec26ecdc9a91961b2d9c7077a44928ad701299`。Mistfang検証入口と4枚の素材は候補コミット `a04c4e7768e62d633bc813bab12535b74d896ced` のものを使用する。Battle終了後だけS008へのリンクが開く。PR #51のデータは使用していない。

- 入口は `prototype/common-engine-v2-audiofree/unified.html?story=S008`。Mistfangから確認する場合は同階層の `mistfang/index.html` を使う。
- Scene 03は河川撮影で偶然写った伏線、Scene 06は道案内の証言、Scene 14は親切の自覚とQ8への Me, too.、Scene 16は川の異変への短い反応を確認する。限定修正後は通常台詞92件とCommunication 10問の計102件。ZIPは89件と10問だった。
- `qa-corpus.json` はZIPの104判定候補と19枚のSHA-256を保持する。10問のGoal、モデル文、ヒント、判定ルールはZIPと同一。追加ACCEPT候補は承認待ち。ZIP記載の原稿照合未完了部分を独立QAで確認する。
- Actionsの同一HEADのNode・Chromium結果と `s008-and-mistfang-chromium` アーティファクトで再現する。Chromiumの音声認識は模擬。使用画像は `images/008/s008_g01.png` から `s008_g19.png`。
- 画面証拠でG03・G13・G14を比較し、Kongの角2本、Megに狐耳がないこと、Dream Monsterの連続性と主人公視点を目視する。幅320・390・768・1200でレイアウト証拠を確認し、108px・140pxの両状態で重要な被写体が隠れていないか確認する。
- iPhoneでS008起動、縦・横の見切れ、画面下端、台詞の可読性、ブラウザ対応時の実マイク、途中再開を確認する。正式PASSとProduction統合はそれぞれ独立QAとDirectorの判断を待つ。

## Director承認済み英文修正

[PR #63の承認記録](https://github.com/kwgkw452-collab/Quest/pull/63#issuecomment-7393239328) に従い、英語タイトルを *Long River Village & The Dream Monster* に更新し、Scene 03・06・12・14・16の通常台詞7件と対応する日本語サポートを更新した。対象の英文と日本語サポートは `story.test.cjs` で照合する。補完原稿全件と追加ACCEPT候補の承認は別途継続。
