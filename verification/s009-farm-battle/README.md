# Eigo DE Quest 009 — 農場バトル単体・コード検証版

このディレクトリが農場バトルの実装とテストの管理対象です。画像原本はこの公開ブランチに含めず、ステージ表示には代替ラベルを使います。バトル後は009本編の冒頭2場面の試作へ進みます。3場面目以降は含まず、この版は本番用ではありません。

- 既存 Monster Battle・Pico Support・Speech の同一バイトの依存を同梱。参照元は source-manifest.json。
- 穀類・野菜の異なる3語でクリア。フルーツはピコが除外を案内、同じ作物の別名や複数形は重複。発話なしで進む場合はクリア扱いにしない。
- 最終候補の語彙・タップ位置・実機マイク・独立QAは本番前に別途確認。004〜008、本番の進行およびセーブを書き換えない。
- このディレクトリで `node --test tests/farm.test.cjs`。UIは `python3 -m http.server 8769 --bind 127.0.0.1` で起動し、Chromeで `http://127.0.0.1:8769/`。PlaywrightのUI検証は別ターミナルで `CHROMIUM=/path/to/chromium python3 tests/browser.py`（音声認識は模擬）。

### 承認済み画像を付けた内部確認

公開ブランチと同じコードのまま、非公開の承認原本をこのディレクトリ内の `assets/b00-approved.png` と `assets/g01-key-visual-approved.png` に置く。画像ディレクトリは Git の対象外。ローカルHTTPを起動し、`http://127.0.0.1:8769/?art=local` を開いたときだけ画像を読み込む。通常URLや公開サイトでは代替ラベルを表示し、画像を探しにいかない。画像がなくてもバトルは進められる。
三つの欄は正解した語だけが埋まる。重複・果物では増えず、無発話で先へ進んでもクリアにしない。

本編試作は既存Story Runner・ローカルJudge・Picoを使う。収穫の導入、既存の初稿Q01「何をしているの？」とQ02「手伝おうか？」まで。発話を飛ばしても次の会話に進むが、正解には数えない。G02未承認のためG01キービジュアルを共用し、追加の絵や音声は作っていない。

### 正解判定の追加

- キャベツは cabbage、大根は radish と表示（daikon / daikon radish / white radish / Japanese radish も同じ作物）、ピーマンは green pepper / green bell pepper / bell pepper、ナスは eggplant / aubergine。複数形も可。同じ野菜の別名では枠を追加しない。
- 追加の野菜は cucumber（きゅうり）、lettuce（レタス）、spinach（ほうれん草）、broccoli（ブロッコリー）、tomato（トマト）、sweet potato（さつまいも）、turnip（かぶ）、cauliflower（カリフラワー）。料理での分類に従い、トマトは野菜として認める。
- Q02の申し出は Can I/Can we/Could I/Could we/Shall I/Shall we help (you)? に加え、Shall we help (you) with this/the harvest?、Shall we give you a hand? も正解。Shall we で始まるだけでは正解にしない。
