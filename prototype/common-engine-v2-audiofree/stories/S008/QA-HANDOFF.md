# S008 独立QA引き継ぎ

基準は非音響V2の認定コミット `c8ec26ecdc9a91961b2d9c7077a44928ad701299`。Mistfang検証入口と4枚の素材は候補コミット `a04c4e7768e62d633bc813bab12535b74d896ced` のものを使用する。Battle終了後だけS008へのリンクが開く。PR #51のデータは使用していない。

- 入口は `prototype/common-engine-v2-audiofree/unified.html?story=S008`。Mistfangから確認する場合は同階層の `mistfang/index.html` を使う。
- Scene 03は河川撮影で偶然写った伏線、Scene 06は道案内の証言、Scene 14は親切の自覚とQ8への Me, too.、Scene 16は川の異変への短い反応を確認する。一括修正V2後は通常台詞106件とCommunication 10問。ZIPは89件と10問だった。
- `qa-corpus.json` は既存候補、S008限定の冠詞許容・Q5更新の判定候補、19枚の原本SHA-256を保持する。Q5以外のGoal、モデル文、ヒントは従来どおり。未承認の追加ACCEPT候補は承認待ち。ZIP記載の原稿照合未完了部分を独立QAで確認する。
- Actionsの同一HEADのNode・Chromium結果と `s008-and-mistfang-chromium` アーティファクトで再現する。Chromiumの音声認識は模擬。使用画像は `images/008/s008_g01.png` から `s008_g19.png`。
- 画面証拠でG03・G13・G14を比較し、Kongの角2本、Megに狐耳がないこと、Dream Monsterの連続性と主人公視点を目視する。幅320・390・768・1200でレイアウト証拠を確認し、108px・140pxの両状態で重要な被写体が隠れていないか確認する。
- iPhoneでS008起動、縦・横の見切れ、画面下端、台詞の可読性、ブラウザ対応時の実マイク、途中再開を確認する。正式PASSとProduction統合はそれぞれ独立QAとDirectorの判断を待つ。

## Director承認済み英文修正

[PR #63の承認記録](https://github.com/kwgkw452-collab/Quest/pull/63#issuecomment-7393239328) に従い、英語タイトルを *Long River Village & The Dream Monster* に更新し、Scene 03・06・12・14・16の通常台詞7件と対応する日本語サポートを更新した。対象の英文と日本語サポートは `story.test.cjs` で照合する。補完原稿全件と追加ACCEPT候補の承認は別途継続。

## Directorプレイ検収 一括修正V2

[一括指示](https://github.com/kwgkw452-collab/Quest/pull/63#issuecomment-7425117667)・[冠詞指示](https://github.com/kwgkw452-collab/Quest/pull/63#issuecomment-7423546992)。

- Scene 09はG08で準備、メグの申し出の後でG09、提供の台詞の後でG10と新Q5。Scene 15はG16でおにぎりを紹介し、G17に切り替えてQ9、その後G18で記念写真。
- Scene 04・14にメグの夢を追加。日常の写真の会話はG16を維持し、モンスター自身の気づきとQ8後の Me, too. を確認する。メグの追加台詞はDirector再プレイ検収対象。
- 許容する名詞句の冠詞位置だけを判定データで省略・置換可能にした。冠詞のない既存の表現と、意味を担う a lot は個別に維持する。Q5は料理の肯定的評価を尋ねる文を全文照合する。
- 旧Q5到達前・正答直後のScene 09のSaveは変更後の準備台詞へ戻り、改訂Q5まで進行できる。Scene 09をすでに抜けたSaveはその地点から再開する。
