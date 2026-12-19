# Eigo DE Quest 009 — 農場バトル単体・コード検証版

このディレクトリが農場バトルの実装とテストの管理対象です。画像原本はこの公開ブランチに含めず、ステージ表示には代替ラベルを使います。S009本編には接続しません。

- 既存 Monster Battle・Pico Support・Speech の同一バイトの依存を同梱。参照元は source-manifest.json。
- 穀類・野菜の異なる3語でクリア。フルーツはピコが除外を案内、同じ作物の別名や複数形は重複。発話なしで進む場合はクリア扱いにしない。
- 最終候補の語彙・タップ位置・実機マイク・独立QAは本番前に別途確認。004〜008、本番の進行およびセーブを書き換えない。
- このディレクトリで `node --test tests/farm.test.cjs`。UIは `python3 -m http.server 8769 --bind 127.0.0.1` で起動し、Chromeで `http://127.0.0.1:8769/`。PlaywrightのUI検証は別ターミナルで `CHROMIUM=/path/to/chromium python3 tests/browser.py`（音声認識は模擬）。
