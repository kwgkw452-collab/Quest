# Eigo DE Quest — 実装契約 V1
発行日 2026-12-06 / 管理者 PM / 最終承認 Director
## 1. 権限
Directorは仕様とProduction統合を承認。PMは正式原本・構成・変更範囲を指定。Codexは実装。独立QAは最終PASS。Workは素材制作のみ。実装者は契約・承認記録・検査基準を変更しない。追加課金禁止。
## 2. 唯一の作業入力
PMが発行した本契約の固定commitと対象作業Manifestのみを使用。過去会話、旧PR、旧仕様、旧パッチから仕様を推測・復元しない。指定された原本から開始する。Manifestに不足や不一致があれば対象作業を停止しPMへ報告（無関係な作業は継続）。
## 3. PlatformとContentの分離
Platform変更は専用作業でのみ許可。Story担当に渡すのは指定Story Packageと読み取り専用の公開インターフェース・固定エンジン。Story作業ではエンジン、UI、Pico、Speech、Judge、Save、音響、既存Story、承認済みGraphic、検査基準を変更しない。別Repository・権限分離は未実施。既存LOCKを利用し、新規管理システムを作らない。
## 4. 作業前
基準commit、Engine/Picoの固定commitとファイル識別子、Story原本blob、Graphicの数とblob、変更許可ファイルを照合。作業ツリーが指定基準と一致すること。未認定エンジンを完成扱いしない。
## 5. 提出条件
基準commitからの git diff --stat と git diff --name-status、未追跡ファイル確認、許可外変更数0、エンジン・Graphic・他話・検査基準の無断変更数0。指定された内容と実際のデータを照合。固定SHAのプレイURLを提出。PMは差分を直接確認し独立QAは変更影響範囲を検収。許可外変更があれば不採用。正答データを実装に合わせて勝手に更新しない。Productionへのマージ禁止。
## 6. 現時点の構成（候補、最終PASSではない）
基準commit: 03b1f23f0f3cceb24a6fd15478a859e7e559a5c8
保存ブランチ: master-v2-20261206-03b1f23
S008作業ブランチ: story/s008-clean-master-20261206
実際のエンジン配置: prototype/common-engine-v2-audiofree/
S008素材: prototype/common-engine-v2-audiofree/stories/S008/story.json blob 4b4bc1373dca987f3d2f9ed0de2db26d1b1207dc
Graphic: 19枚、1560×720、原本変更禁止
- images/008/s008_g01.png 849ca0e136fb823997b43c1a5232b6037cff24d6
- images/008/s008_g02.png 5d353347537586674e15908c3c0da865fe0482c5
- images/008/s008_g03.png e4020fc9a02887d6a62332d435c3fa2ed40b4c25
- images/008/s008_g04.png ec7891f0b1b2b432daae6cb405157217dd4986ff
- images/008/s008_g05.png 0cafe501870dd3ccf0a930c9dccbf1de4375df69
- images/008/s008_g06.png 6127d9c34e2cae5d53dc40206a715d78ca702401
- images/008/s008_g07.png 74e6f2e8ccd0cfe98080c423e76d0f1c98b9a787
- images/008/s008_g08.png 47c3c2f4d5d5a04799e40818ec6028b0e28687e7
- images/008/s008_g09.png 331540912951e902ab6d20457b298deca63c7837
- images/008/s008_g10.png 0f55ea1f7842df41813ceae5ccefdc07e3db1aa8
- images/008/s008_g11.png 2f63cfd6fb2bec9d691d8e780433778f04e3c3a4
- images/008/s008_g12.png 49c5bc6b469d07583d4e1ae35efcc84fa2dab534
- images/008/s008_g13.png 0ff66f79c7fae30d6579abffe570de956fa0bb0f
- images/008/s008_g14.png 1e7c203a9838b2282071fdab6dbfae72ca36de99
- images/008/s008_g15.png 8c01a76211b05b236634c7e2659cc0ced1e5eca1
- images/008/s008_g16.png 56b765d8aa7fbd9c32b8b25f0ffebb37d6c5e0a8
- images/008/s008_g17.png f52899c7f73c7bfa1566807691d8ddada67129a3
- images/008/s008_g18.png 1035078e6d41dbcd86cdcc0d54fb73cf367a3e95
- images/008/s008_g19.png d23b53e8f4577c478cf0cc1834d88e17fcbbe8a3
Q6 Are you the dream monster? / Q7 Can our dreams come true? / Q8 We are very happy, too.
## 7. 現行の特別なPlatform作業
割合修正は未反映。通常・Support0=15%、Support1〜3・認識結果=140/720×100%。Graphic全枠を維持し、画像だけを縮小しない。許可される製品コードは prototype/common-engine-v2-audiofree/unified.css の該当表示処理のみ。必要な検査・リリースメタデータ更新はPMが別途明示し、無断更新禁止。Story、Graphic、Pico、他機能変更禁止。既存MASTERを保持。固定候補の新SHAと限定検収を確認するまでStory再実装の基準を正式認定しない。
## 8. 運用
PMが対象作業ごとにManifest（固定SHA・原本パス/blob・許可ファイル・受入条件）を発行。契約を変更する場合はPMが新しい版を保存しDirectorの仕様決定と区別する。本ファイルを作っただけでは自動読込や強制権限は成立しない。CI全体FAIL、iPhone実機、独立QA、正式権限保護は未解決。S001〜004と音響は対象外。
