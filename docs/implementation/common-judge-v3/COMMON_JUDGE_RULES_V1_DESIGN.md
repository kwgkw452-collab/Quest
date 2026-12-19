# Eigo DE Quest — 共通Judge 最小仕様 V2（Director決定）
Date: 2026-12-11
Status: SPEC APPROVED (principles) / CODE NOT IMPLEMENTED / QA NOT PASSED
Supersedes: 本ファイルの旧「設計V1」。旧版はGit SHA `7ff5867de6870e3d001ba9396a7891002dc35d7b` に保存。
Scope: Story Communication の発話判定。Monster Battle・SpeechRecognition・音響・Pico Support UIは対象外。
Source: Directorによる2026-12-11の方針確認。Productionへ反映しない。

## 1. 最小の共通仕様（固定）
1. **冠詞**: a / an / the / 冠詞なしの違いをACCEPT判定上で許容する。
2. **名詞の単数・複数**: monster/monsters、dream/dreams、food/foods等を許容する。
3. **三単現**: come/comes、like/likes、go/goes、study/studies、watch/watches等の現在形一般動詞の活用差を許容する。
4. **肯定・否定を維持**: 参照する**登録済みACCEPT英文**が肯定なら発話も肯定、否定なら発話も否定である必要がある。not / n't / cannot / won't等の有無が違う発話をACCEPTしない。否定語があるだけで無条件REJECTしてはならない。
5. **主語・目的語は保持**: I/we/you/us等を交換する共通処理は作らない。別主語を正解にする場合はその問題のACCEPTへ別途登録する。
6. **問題別ACCEPTは独立**: dream come trueは共通の文法機能に含めない。Q7に必要なら問題固有のACCEPT表現または単純なフレーズ一致で管理する。共通Judgeにdream専用処理を作らない。

## 2. 処理範囲と安全条件
- まず表記の正規化（大文字小文字・空白・句読点・短縮形）。don't→do not、can't→cannot、won't→will not等は**否定を保存**してから比較する。
- 事前に登録されたACCEPT英文それぞれと、発話を**同じ**冠詞・名詞数・三単現正規化で比較する。語の順序、主語、目的語、否定の違いは消さない。
- 既存の明示REJECT・除外ルールがACCEPTより優先する。
- 語形処理は辞書・品詞上の対応表を使う。末尾s/esを無条件に切り取る方法は禁止（this, is, us, class等を壊さない）。
- a lot, a few, a little等、a/an/theに見えても句の意味を構成する部分は保護する。
- 文全体の意味解析AIは作らない。比較不能な表現はUNKNOWN（既存の明示REJECTがある場合のみREJECT）。
- 生徒に表示する模範英文とPicoヒントは、文法的に正しい英語のまま変更しない。
- 現行のschemaVersion 1・既存ACCEPT/Judgeは、変更後も認定済みStoryの判定結果を無断で変えないよう回帰検証する。
- 三単現は**一般動詞の活用差**のみを対象とする。is/are/am の対応や過去形はこの仕様には入れない。これは過剰実装を防ぐための境界。
- 判定はACCEPT/REJECT/UNKNOWN。意図的な否定逆転を明示除外にする場合はREJECT、単に合致しない場合はUNKNOWNでもよい。ただし逆転を**ACCEPTしない**ことは必須。

## 3. Q7は別契約
- Q7に限り `dream come true` をACCEPTの基準にできる。共通処理により `dreams come true`, `dream comes true` の語形差を吸収する。
- `Can our dreams come true?` のように前後の語がある場合に受け入れるには、**Q7の問題固有**のフレーズ照合が必要。これは共通文法正規化とは独立した小さな機能。
- `Dreams don't come true.` は肯定形Q7のACCEPTに合致しない。専用の意味解析機能は導入しない。

## 4. 固定テスト契約
各ケースは **modelまたは登録ACCEPT / utterance / expected** の組として記録。モデルの否定・肯定、主客逆転、冠詞、単複、三単現、熟語の保護、短縮形を必須にする。
テストデータ: `MINIMAL_JUDGE_ACCEPTANCE_V2.json`。
判定の期待値 `NOT_ACCEPT` はREJECTまたはUNKNOWNのいずれかを許す。無理にREJECTへ分類するための複雑な処理は作らない。

## 5. 実装ゲート
1. 上記テストを先に固定し、期待値を途中で書き換えて合格を作らない。
2. 既存Judgeの最小改修のみを別開発ブランチで行い、PR #61認定の基準点を保全。
3. S005–S007の回帰結果、S008の全10問、既存Save・Pico Support・表示は不変を確認。
4. 独立QAがPASSとするまでProductionには取り込まない。Directorのマージ承認が必要。

本書は正式な**実装基準**であり、コード完成を宣言するものではない。
