# Eigo DE Quest — 共通発話Judge 設計 V1（実装前仕様）
Date: 2026-12-10
Status: DESIGN / IMPLEMENTATION PENDING / QA PENDING
Scope: S005以降のStory Communication、今後のStory。Monster Battle Vocabulary判定と音響には適用しない。
Baseline reviewed: PR #73 HEAD `849bd78fb25b129754d5f909c0f2a932391b9739`; `prototype/common-engine-v2-audiofree/judge.cjs`, `schema.cjs`, `stories/S008/story.json`。
Authority: Directorが確定した「冠詞・単複の不問」「Q7 dream come trueを幅広くACCEPT」「意味の否定・逆転はACCEPTしない」。この文書の未決事項は実装設計案であり、DirectorによるStory LOCKとは別。

## 1. 目的と非目標
- 英文の長いACCEPT列挙を減らし、共通の冠詞・単数複数の許容と、Communication問題ごとの意図判定をデータ化する。
- 正答モデル `modelEn` およびPicoの3段階ヒントは正しい英文のまま。誤文の許容は発話判定だけに作用する。
- 単純なキーワード包含だけでは文意が判断できない。明示した語順・境界・否定・逆方向チェックを組み合わせる。AI/APIへの必須依存なし。
- エンジン、Story、Graphic、Save、UI、Speech API、Productionを本書の追加だけで変更しない。

## 2. 設計原則
1. **共通の正規化**: NFKC、小文字化、句読点・余分な空白の吸収、既知の短縮形（we're→we are, don't→do not, can't→cannot, won't→will not, where's→where is, we're→we are 等）。アポストロフィ由来の否定を消さない。
2. **冠詞の許容**: a / an / the の差異・省略を許すが、`a lot`, `a little`, `a few`, 固有の熟語などを単純削除しない。冠詞吸収は句/名詞句のマッチングで行い、文全体の単語を無条件で削除しない。
3. **単複の許容**: ルールで指定された名詞に限り `monster/monsters`, `dream/dreams`, `food/foods` などの変化を同一視する。未知語に対して末尾sを一律削除することは禁止（`us`, `is`, `this`, `does`, `class` などの破壊防止）。ユーザーの「単複は不問」は判定方針としてグローバルで、辞書・指定トークンへの実装は安全な方法で行う。動詞の `come/comes` などは必要な問題の許容形として定義する。
4. **問題の意味を守る**: `Can we help you?` と `Can you help us?` は同一視しない。否定（not/never/no/cannot/do not 等）が命題を打ち消す発話をACCEPTしない。
5. **完全一致や決まった句だけでなく意図を指定**: OFFER_HELP（援助の申し出）、IDENTIFY_DREAM_MONSTER（本人確認）、DREAM_COME_TRUE（夢の実現）等、各Storyで必要な意図をルールで表現する。ただし何でも受理する意味推定をしない。
6. **判定結果**: ACCEPT（目的達成）、REJECT（明確に逆の意味・禁止）、UNKNOWN（不足・曖昧・未登録）。明示の除外と意味衝突が常にACCEPTより優先。
7. **既存互換**: `schemaVersion:1` の旧 `rule.accept` / `fullPatterns` / `excludeExact` 等はそのまま読める。新規ルールは明示された `ruleV2` フィールドに限定し、既存Storyを一斉変更しない。新フィールド対応はschema・judgeの同時実装を必須とする。

## 3. 提案するStory JSON拡張（未実装）
例は**設計用形式**。現行 `schema.cjs` は `ruleV2` を受け付けないため、そのまま `story.json` に投入しない。

### 共通デフォルト（Storyパック側のメタデータ例）
```json
{
  "judgeProfile": {
    "version": 2,
    "scope": "story-communication",
    "ignoreArticles": true,
    "ignoreNounNumber": true,
    "rejectContradictions": true
  }
}
```

### Q3：援助の申し出
```json
{
  "ruleV2": {
    "intent": "offer_help",
    "acceptPatterns": [
      {"sequence": [["can", "could", "may", "shall"], ["we", "i"], ["help"], ["you"]]},
      {"sequence": [["do"], ["you"], ["need"], ["help"]]}
    ],
    "rejectPatterns": [{"sequence": [["can"], ["you"], ["help"], ["us"]]}]
  }
}
```
`Shall we help you?` を受理する。パターンは**全文を対象とした語列の選択肢**であり、単に単語を含めばよいわけではない。`Do you need help?` は自然な意図候補として示すもので、Story別の最終ACCEPT原本への追加にはDirector確認が必要。

### Q6：ドリームモンスター本人確認
```json
{
  "ruleV2": {
    "intent": "identify_dream_monster",
    "acceptPatterns": [
      {"sequence": [["are"], ["you"], [{"nounPhrase":"dream monster"}]]}
    ],
    "nounFamilies": [["dream monster", "dream monsters"]]
  }
}
```
名詞句 `dream monster` の前の `a/an/the/なし` を同一視。 `Are you a dream monster?` と `Are you the dream monsters?` は受理対象。`Are you the fisherman?` は不受理。

### Q7：夢がかなうか（特別に寛容な設定）
```json
{
  "ruleV2": {
    "intent": "dream_come_true",
    "allowFragment": true,
    "orderedGroups": [
      ["dream", "dreams"],
      ["come", "comes"],
      ["true"]
    ],
    "maxGapTokens": 3,
    "rejectContradictions": true
  }
}
```
`Dream come true.`, `Dreams come true.`, `Dream comes true.`, `Can our dreams come true?`, `Will my dream really come true?` を受理対象。`dream`→`come`→`true` の順を守り、最大3語の間隔を許容する。疑問詞・主語・助動詞はあってもよい。意味を反転する否定（`dreams don't come true`, `dreams cannot come true`）は除外する。これ以上の自由な言い換えは問題固有の許可済みパターンで追加する。※ `come true` の単語間に意味の異なる動詞が割り込むケースはUNKNOWNにする。

## 4. 判定手順（契約）
1. 入力空欄・音声未確定→UNKNOWN。
2. 文字正規化とトークン化（句読点・短縮形・単複・冠詞の扱いはプロファイル別）。
3. まず不許可の全文、逆方向の役割、否定のスコープ、命題衝突を検査。明確な反対命題→REJECT。否定があるだけで機械的にREJECTしない（例：`I don't know if dreams come true` はUNKNOWNであり得る）。
4. 次に旧来の正確なACCEPT全文と新しい許可パターンを照合。ルールごとに全文一致、名詞句正規化、順序付き語列、例外を適用。
5. 強い意図一致→ACCEPT。確定不能・余計な句で意味が変わるもの・不自然な語順→UNKNOWN。
6. 判定結果と `reason`、`matchedRuleId` を返し、ログに残す。ユーザーには判定内部を表示しない。

## 5. 単複・冠詞の実装境界
- **全Story共通の既定値は許容**。対象はCommunication。
- 単複を同一視する辞書は拡張可能にし、最低限 `dream(s)`, `monster(s)`, `food(s)`, `person/people` などを試験する。ただし `person/people` は単なる単複を超える自然語変形として別辞書に登録。
- `a lot` / `a few` 等、冠詞に見えても意味を持つ塊は保護する。説明可能な例外を用意。
- 辞書未収録の単複差は誤ACCEPTせずUNKNOWNに倒す。追加辞書は全Storyで同じテストにかける。
- 冠詞/単複の無視は語句の意味を変える場合の無条件ACCEPTではない。否定・代名詞や主客の逆転・目的外の文は保護する。

## 6. S008での最小必須検収
| 問題 | 入力 | 期待 |
|---|---|---|
| Q1 | Where is a monster? / Where are the monsters? | ACCEPT |
| Q2 | I want to protect everybody. / I want to protect all of you. | ACCEPT |
| Q2 | I don't want to protect everyone. | REJECT |
| Q3 | Shall we help you? / Could I help you? | ACCEPT |
| Q3 | Can you help us? | REJECT |
| Q4 | We will help you. / We'll help you. | ACCEPT |
| Q4 | We cannot help you. | REJECT |
| Q5 | Is it yummy? / Does the foods taste good? | ACCEPT |
| Q5 | It is yummy. | UNKNOWN |
| Q6 | Are you a dream monster? / Are you the dream monsters? | ACCEPT |
| Q6 | Are you the fisherman? | REJECT |
| Q7 | Dream come true. / Dreams come true. / Dream comes true. | ACCEPT |
| Q7 | Can our dreams come true? / Can we make our dreams come true? | ACCEPT |
| Q7 | Dreams don't come true. | REJECT |
| Q8 | We're very glad, too. / We are very happy, too. | ACCEPT |
| Q8 | We are not happy. | REJECT |
| Q9 | Thanks for a food. / Thank you for the foods. | ACCEPT |
| Q9 | Give me food. | REJECT |
| Q10 | Good luck. / Take care. / Goodbye. / See you. | ACCEPT |
| Q10 | Bad luck. | REJECT |

備考: Q1 `Where are the monsters?` のbe動詞変化、Q5 `Does the foods ...` の主述不一致は、冠詞・単複許容と整合する発話判定寛容度として試験する。`Shall we help you?` と `Are you a dream monster?` はユーザー明示承認。Q3/Q5等で本文に追加された未承認の自然表現は、Directorによる最終Story用ルール確定で採否を整理する。

## 7. 実装の分離とQA Gate
- 第1段階: Schema拡張 `ruleV2` と `judgeProfile` を導入（旧 `rule` は完全互換）。
- 第2段階: 共通トークナイザ・冠詞と名詞数の正規化・否定/主客防御・順序付きパターン判定。
- 第3段階: S008の認定済みJSONを**別版**（例 `S008-#002.json`）へ移行。現行 `S008-#001.json` は不変。
- 第4段階: ケース別判定表、旧S005–S007回帰、S008全10問、Save再開、Pico Support、ブラウザ/実機検証。
- 技術実装とテストはCodex担当、PMは仕様と変更管理、独立QA Labが最終PASS、DirectorがProduction承認。
- 既存のPR #61認定エンジン・グラフィック・本番ブランチは上書きしない。再実装する場合も認定コードを基準点とする。

## 8. この設計の状態
- 「共通で冠詞/単複を不問」「意味反転を受理しない」「Q7は非常に寛容」「Pico/modelは正しい英文」の**方針はDirector決定**。
- `ruleV2` の命名、具体的なJSON形式、`maxGapTokens:3`、候補別の網羅と境界値は**PM設計案**。Directorの個別Story LOCKと混同しない。
- 本書は設計書。コード反映、独立QA、Production反映は未実施。
