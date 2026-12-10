# Eigo DE Quest — 共通発話Judge 設計 V1（実装前仕様）
Date: 2026-12-10
Status: DESIGN / IMPLEMENTATION PENDING / QA PENDING
Scope: S005以降のStory Communication、今後のStory。Monster Battle Vocabulary判定と音響には適用しない。
Baseline reviewed: PR #73 HEAD `849bd78fb25b129754d5f909c0f2a932391b9739`; `prototype/common-engine-v2-audiofree/judge.cjs`, `schema.cjs`, `stories/S008/story.json`。
Authority: Directorが確定した「冠詞・単複・三単現の不問」「Q7 dream come trueを幅広くACCEPT」「意味の否定・逆転はACCEPTしない」。この文書の未決事項は実装設計案であり、DirectorによるStory LOCKとは別。

## 1. 目的と非目標
- 英文の長いACCEPT列挙を減らし、共通の冠詞・単数複数・三人称単数現在形の許容と、Communication問題ごとの意図判定をデータ化する。
- 正答モデル `modelEn` およびPicoの3段階ヒントは正しい英文のまま。誤文の許容は発話判定だけに作用する。
- 単純なキーワード包含だけでは文意が判断できない。明示した語順・境界・否定・逆方向チェックを組み合わせる。AI/APIへの必須依存なし。
- エンジン、Story、Graphic、Save、UI、Speech API、Productionを本書の追加だけで変更しない。

## 2. 設計原則
1. **共通の正規化**: NFKC、小文字化、句読点・余分な空白の吸収、既知の短縮形（we're→we are, don't→do not, can't→cannot, won't→will not, where's→where is, we're→we are 等）。アポストロフィ由来の否定を消さない。
2. **冠詞の許容**: a / an / the の差異・省略を許すが、`a lot`, `a little`, `a few`, 固有の熟語などを単純削除しない。冠詞吸収は句/名詞句のマッチングで行い、文全体の単語を無条件で削除しない。
3. **単複の許容**: ルールで指定された名詞に限り `monster/monsters`, `dream/dreams`, `food/foods` などの変化を同一視する。未知語に対して末尾sを一律削除することは禁止（`us`, `is`, `this`, `does`, `class` などの破壊防止）。ユーザーの「単複は不問」は判定方針としてグローバルで、辞書・指定トークンへの実装は安全な方法で行う。三単現の動詞語形については次項の共通規則で扱う。
4. **三単現の許容**: 現在形の一般動詞 `come/comes`, `like/likes`, `watch/watches`, `study/studies`, `go/goes` を、判定上は同じ動詞として扱う。語尾の `s/es/ies` は辞書・屈折規則で判定し、名詞の単複と混同しない。`do/does` と `have/has` も、質問形・助動詞など文法上の役割を維持できる場合に限り許容する。`is/are` のようなbe動詞の主語一致も、既に単複許容を指定した問題に限って対象にする。時制（`did`、`went`）・否定・主語・目的語・命題の違いは吸収しない。
5. **問題の意味を守る**: `Can we help you?` と `Can you help us?` は同一視しない。否定（not/never/no/cannot/do not 等）が命題を打ち消す発話をACCEPTしない。
6. **完全一致や決まった句だけでなく意図を指定**: OFFER_HELP（援助の申し出）、IDENTIFY_DREAM_MONSTER（本人確認）、DREAM_COME_TRUE（夢の実現）等、各Storyで必要な意図をルールで表現する。ただし何でも受理する意味推定をしない。
7. **判定結果**: ACCEPT（目的達成）、REJECT（明確に逆の意味・禁止）、UNKNOWN（不足・曖昧・未登録）。明示の除外と意味衝突が常にACCEPTより優先。
8. **既存互換**: `schemaVersion:1` の旧 `rule.accept` / `fullPatterns` / `excludeExact` 等はそのまま読める。新規ルールは明示された `ruleV2` フィールドに限定し、既存Storyを一斉変更しない。新フィールド対応はschema・judgeの同時実装を必須とする。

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
    "ignoreThirdPersonSingular": true,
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

### Q7：夢がかなうか（簡単なフレーズ一致）
Director方針は、Q7に限り `dream come true` をACCEPTフレーズとして登録し、共通の名詞単複・三単現を同時に適用すること。専用のdream意味解析エンジンは作らない。

```json
{
  "ruleV2": {
    "acceptPhrase": "dream come true",
    "match": "ordered-contiguous-phrase",
    "rejectContradictions": true
  }
}
```

上記は**設計例で未実装**。正規化された語列に `dream come true` が連続出現すれば、前後に `Can our`、`Will my` 等があっても受け入れる。`dream/dreams`（名詞単複）と `come/comes`（三単現）は共通判定で同一視する。`Dreams don't come true.` は否定が優先してREJECT。`Can we make our dreams come true?` もフレーズ一致で受理。不要な単語挿入や意味を変える句がある場合はUNKNOWNまたはREJECTにする。

## 4. 判定手順（契約）
1. 入力空欄・音声未確定→UNKNOWN。
2. 文字正規化とトークン化（句読点・短縮形・単複・冠詞・三単現の扱いはプロファイル別）。
3. まず不許可の全文、逆方向の役割、否定のスコープ、命題衝突を検査。明確な反対命題→REJECT。否定があるだけで機械的にREJECTしない（例：`I don't know if dreams come true` はUNKNOWNであり得る）。
4. 次に旧来の正確なACCEPT全文と新しい許可パターンを照合。ルールごとに全文一致、名詞句正規化、順序付き語列、例外を適用。
5. 強い意図一致→ACCEPT。確定不能・余計な句で意味が変わるもの・不自然な語順→UNKNOWN。
6. 判定結果と `reason`、`matchedRuleId` を返し、ログに残す。ユーザーには判定内部を表示しない。

## 5. 冠詞・単複・三単現の実装境界
- **全Story共通の既定値は冠詞・単複・三単現の許容**。対象はCommunication。
- 単複を同一視する辞書は拡張可能にし、最低限 `dream(s)`, `monster(s)`, `food(s)`, `person/people` などを試験する。ただし `person/people` は単なる単複を超える自然語変形として別辞書に登録。
- `a lot` / `a few` 等、冠詞に見えても意味を持つ塊は保護する。説明可能な例外を用意。
- 三単現の活用も共通辞書・規則で扱い、`come/comes`、`like/likes`、`watch/watches`、`study/studies`、`go/goes`、`do/does`、`have/has` を必須試験とする。語形の違いだけを許容し、否定や主語/目的語の交替は許容しない。
- 辞書未収録の単複・三単現差は誤ACCEPTせずUNKNOWNに倒す。追加辞書は全Storyで同じテストにかける。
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
| Q7 | Dream come true. / Dreams come true. / Dream comes true. | ACCEPT（名詞単複＋三単現） |
| Q7 | Can our dreams come true? / Can we make our dreams come true? | ACCEPT |
| Q7 | Dreams don't come true. | REJECT |
| Q8 | We're very glad, too. / We are very happy, too. | ACCEPT |
| Q8 | We are not happy. | REJECT |
| Q9 | Thanks for a food. / Thank you for the foods. | ACCEPT |
| Q9 | Give me food. | REJECT |
| Q10 | Good luck. / Take care. / Goodbye. / See you. | ACCEPT |
| Q10 | Bad luck. | REJECT |

| 共通三単現 | Does it taste good? / Do it taste good? | 同一の意図ならACCEPT（Q5） |
| 共通三単現 | He likes it. / He like it. | 同一の意図ならACCEPT（該当する問題に限る） |
| 共通三単現 | I don't like it. / I likes it. | 意味・主体・否定が異なるため一律ACCEPT禁止 |

備考: Q1 `Where are the monsters?` のbe動詞変化、Q5 `Does the foods ...` の主述不一致は、冠詞・単複許容と整合する発話判定寛容度として試験する。`Shall we help you?` と `Are you a dream monster?` はユーザー明示承認。Q3/Q5等で本文に追加された未承認の自然表現は、Directorによる最終Story用ルール確定で採否を整理する。

## 7. 実装の分離とQA Gate
- 第1段階: Schema拡張 `ruleV2` と `judgeProfile` を導入（旧 `rule` は完全互換）。
- 第2段階: 共通トークナイザ・冠詞と名詞数と三単現の正規化・否定/主客防御・順序付きパターン判定。
- 第3段階: S008の認定済みJSONを**別版**（例 `S008-#002.json`）へ移行。現行 `S008-#001.json` は不変。
- 第4段階: ケース別判定表、旧S005–S007回帰、S008全10問、Save再開、Pico Support、ブラウザ/実機検証。
- 技術実装とテストはCodex担当、PMは仕様と変更管理、独立QA Labが最終PASS、DirectorがProduction承認。
- 既存のPR #61認定エンジン・グラフィック・本番ブランチは上書きしない。再実装する場合も認定コードを基準点とする。

## 8. この設計の状態
- 「共通で冠詞/単複/三単現を不問」「意味反転を受理しない」「Q7は非常に寛容」「Pico/modelは正しい英文」の**方針はDirector決定**。
- `ruleV2` の命名、具体的なJSON形式、`maxGapTokens:3`、候補別の網羅と境界値は**PM設計案**。Directorの個別Story LOCKと混同しない。
- 本書は設計書。コード反映、独立QA、Production反映は未実施。
