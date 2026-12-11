# Eigo DE Quest — S008 Communication ACCEPT 固定台帳（現行実装の凍結）

Date: 2026-12-12
Status: **IMPLEMENTATION DATA FROZEN / HISTORICAL DIRECTOR LOCK PROVENANCE NOT YET FULLY VERIFIED / QA HOLD**
Scope: S008 Q1–Q10 の明示的 `rule.accept` 全文。StoryやJudgeの仕様変更ではない。

## 原本・根拠
- 現行固定データ: PR #75, commit `e8aa4058e2a3fd912d7639ba8f4bef70f01f47f4`, `prototype/common-engine-v2-audiofree/stories/S008/story.json`, Git blob `e1fde8013eb4f1809a42b005d01980bb3deeb85e`。
- 以前のS008固定原本: commit `31d5a6e89abf97d5ef9401fb54f3a3f1a421c3a4`, Git blob `8ce32c3219328ca6080f88219ad5308e663d59e6`。
- 以前の59文と現行61文の明示ACCEPT差分はQ3の **Shall we help you?** / **Shall I help you?** の2文のみ。両表現は後にDirectorの承認指示を受けて追加。
- 注記: 59文の歴史的LOCK原本と各文の個別承認証跡を**全件独立照合できたわけではない**。本書は現在の登録値を追加修正なしで固定する実装台帳であり、未検証の過去承認を証明するものではない。

## 固定ルール
1. 下表の61文を現行実装のスナップショットとして凍結する。追加・削除・変更は禁止。将来の変更は独立した差分、Director承認、全10問の検証を要する。
2. `modelEn` とPicoヒントは変更しない。共通Judgeの冠詞・名詞単複・三単現の許容による動的ACCEPT、および `fullPatterns` 等で受理される表現は、下表の**明示登録61文とは別**に管理する。
3. 既存の `excludeExact`・`rejectPatterns` 等の優先順位を保護。S005–S007の認定済みLOCK、Judge、Productionは変更しない。
4. これ以上単語単位・一文単位でPR #75へ継ぎ足すことを停止し、差分が必要なら正式原本に戻って一括照合・一括反映を行う。

## 明示ACCEPT登録全10問（固定61文）

### S008_Q01 — モンスターはどこにいますか？

Model: `Where is the monster?`

1. `Where is the monster?`
2. `Where's the monster?`

### S008_Q02 — 私はみんなを守りたい。

Model: `I want to protect everyone.`

1. `I want to protect everyone.`
2. `I want to protect everybody.`
3. `I want to protect each person.`
4. `I want to protect every person.`
5. `I want to protect all of you.`
6. `I want to protect all of them.`
7. `I want to protect all the people.`
8. `I want to keep everyone safe.`
9. `I want to keep everybody safe.`
10. `I want to keep you all safe.`
11. `I want to keep all of them safe.`

### S008_Q03 — 手伝いましょうか？

Model: `Can we help you?`

1. `Can we help you?`
2. `Shall we help you?`
3. `Shall I help you?`
4. `Can I help you?`
5. `May I help you?`
6. `Could we help you?`

### S008_Q04 — 私たちはあなたを助けることができます。

Model: `We can help you.`

1. `We can help you.`
2. `I can help you.`
3. `We will help you.`
4. `We'll help you.`
5. `We are able to help you.`
6. `We can give you a hand.`

### S008_Q05 — この料理はおいしいですか？

Model: `Is it delicious?`

1. `Is it delicious?`
2. `Is it yummy?`
3. `Is this food yummy?`
4. `Does it taste yummy?`
5. `Is it good?`
6. `Does it taste good?`
7. `Do you like it?`

### S008_Q06 — あなたがドリームモンスターなのですか？

Model: `Are you the dream monster?`

1. `Are you the dream monster?`

### S008_Q07 — 私たちの夢はかないますか？

Model: `Can our dreams come true?`

1. `Can our dreams come true?`
2. `Will our dreams come true?`
3. `Can our dreams really come true?`
4. `Can my dream come true?`
5. `Will my dream come true?`
6. `Do dreams come true?`
7. `Does a dream come true?`
8. `Can dreams come true?`
9. `Dream come true.`
10. `Dreams come true.`
11. `Dream comes true.`
12. `Can we make our dreams come true?`

### S008_Q08 — 私たちもとてもうれしいです。

Model: `We are very happy, too.`

1. `We are very happy, too.`
2. `We're very happy, too.`
3. `We are so happy, too.`
4. `We are really happy, too.`
5. `We're very happy as well.`
6. `We are very glad, too.`
7. `We're glad, too.`
8. `We are glad as well.`
9. `We are so glad, too.`
10. `We are really glad, too.`

### S008_Q09 — 食べ物をありがとう！

Model: `Thank you for the food!`

1. `Thank you for the food.`
2. `Thanks for the food.`

### S008_Q10 — 元気でね！（幸運を祈るよ。…別れの時の言葉）

Model: `Good luck!`

1. `Good luck.`
2. `Take care.`
3. `Goodbye.`
4. `See you.`

## データ整合チェック

- Q1–Q10の登録数: Q1:2, Q2:11, Q3:6, Q4:6, Q5:7, Q6:1, Q7:12, Q8:10, Q9:2, Q10:4。合計 **61**。
- 以前のS008原本との変更箇所: [{"key":"S008_Q03","added":["Shall we help you?","Shall I help you?"],"removed":[]}]。
- 本書の追加は**文書だけ**。Story JSONの追加修正、Judge/UI変更、Productionマージ、独立QA PASSの宣言は行わない。
