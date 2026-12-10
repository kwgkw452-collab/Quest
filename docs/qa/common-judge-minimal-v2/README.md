# Common Judge minimal V2 — implementation / independent QA handoff

Status: implementation tests PASS; independent QA / Director HOLD. No Production merge.

## Fixed inputs

- Certified runtime: PR #61, `c8ec26ecdc9a91961b2d9c7077a44928ad701299`.
- Design and immutable 30 cases: `7df4b7ea4e33fe8c8321419268e211e2581c1c20`.
- `docs/implementation/common-judge-v3/` contains byte-identical copies of those two approved inputs. Their PRE_IMPLEMENTATION status is retained as source provenance, not edited into a new specification.
- S008 fixture copies only challenges from that same fixed SHA into `judge-fixtures/S008.json`. No S008 Story is installed in the certified branch.

## Entries and compatibility boundary

`judgeMinimal(rule, utterance)` is the new V2 entry. `judge(rule, utterance)` retains every certified schema-1 decision. Both return `{decision, reason}`. They share the existing exclusion, regex and declared-rule evaluation code. The browser bundle exports both.

The existing `createCommunication(question, {judge: judgeMinimal, recognize, cancelSpeech})` dependency-injection API connects the new Judge; integration tests exercise actual Communication state transitions through this API. No Speech/Save/runner/Story changes are needed.

**The certified player's default Judge has not been globally switched.** There is a real contract conflict: S007 Q4 fixes `Look at birds!` to UNKNOWN, whereas article removal against its registered ACCEPT would permit ACCEPT under V2. S006 Q6 also explicitly registers truncated `Look at the` but locks `Look at` to UNKNOWN. Replacing all old decisions would violate the user's compatibility requirement. No LOCK/expected value is relaxed and no Story-specific exception is embedded in the new Judge. The explicit new entry is the implementation boundary; rollout to existing Story is not claimed. Any future default switch requires a separate Director decision on those contracts.

## Implementation

- Compare complete registered ACCEPTs and utterances using identical normalization.
- Preserve token order, pronouns, copulas, past tense and negation. Expand contractions with negation intact. No unconditional negative rejection. A shared polarity gate also covers the old positive regex/term fallbacks when called through the new entry.
- Remove articles except protected phrase components (`a lot`, `a few`, `a little`, `a bit`, `a couple`, `a number`, `a great deal`, `a good deal`, `the same`) and dangling final articles. Final articles do not introduce a noun and remain distinct from an omitted whole fragment.
- Finite noun-number and present-verb dictionaries are visible in `judge.cjs`. Unknown words stay unchanged; this is not an unrestricted English lemmatizer. There is no suffix-stripping fallback, synonym mapping or dream-phrase handler.
- Original exclusions run before positive matches. In V2, `excludeExact` also wins over grammatically equivalent ACCEPT variants. Legacy exclusion behavior is unchanged.
- Q3 `Shall we help you?` is UNKNOWN on the frozen source. A caller-registered candidate is ACCEPT in the test only. Nothing is added to formal question data.
- Q7 phrase containment remains a question-owned rule. Generic `Dream come true` does not match arbitrary prefixed sentences.

## Reproduce

Run with Node 22+ from repository root:

```sh
node --test prototype/common-engine-v2-audiofree/minimal-judge.test.cjs
node --test prototype/common-engine-v2-audiofree/*.test.cjs prototype/common-engine-v2-audiofree/stories/*.test.cjs prototype/common-engine-v2-audiofree/stories/S007/*.test.cjs
node prototype/common-engine-v2-audiofree/check-runtime-isolation.cjs
node prototype/common-engine-v2-audiofree/stories/generate-legacy-cursors.cjs --check
node tests/speech-mode-audio-isolation-v1-phase1.test.js
node tests/speech-mode-audio-isolation-v1-phase2.test.js
node prototype/common-engine-v2-audiofree/build-browser.cjs
git diff --exit-code -- prototype/common-engine-v2-audiofree/quest-v2.browser.js
```

Results:

- Existing certified Judge against the new fixed 30: 14 PASS / 16 nonmatching ACCEPT expectations, captured before implementation. This is not a failure of the old certified contract.
- V2 fixed contract: **30/30 PASS** without changing expectations.
- V2 contract + boundaries + S008 + Communication injection + browser-bundle parity: **49/49 PASS**.
- All common-runtime Node suites, including existing S005/S006/S007 assertions, 146 S007 variants and the 57-cell S006 matrix: **250/250 PASS**.
- Existing isolation and original-runtime Node suites are also executed by CI; audio/Speech source gates locally **43/43 and 181/181 PASS**.
- Chrome executed the regenerated browser Judge on the same fixed 30: **30/30 PASS**.
- Chrome S005/S006/S007 certified default Judge journeys: **312 dialogue lines / 32 Communication ACCEPT / 16 document pages**, all ends reached; existing Pico hint sequence/reset and all 48 original Graphic references checked. Speech was mocked. `three-story.json` records the original browser test's output.
- S008 all 10 frozen rules: every registered ACCEPT, every explicit REJECT and unrelated UNKNOWN tested with the new entry. `results.json` records the utterances and actual decisions.
- Existing Story/Graphic, UI/Pico, schema, runner, Speech, Save and Monster source files are byte-unchanged against the certified SHA; paths recorded in `results.json`.

## Remaining HOLD / unverified

Independent QA has not certified this implementation. Director has not approved merging it. Physical microphone and iPhone Safari have not been tested; the task changes deterministic Judge code only. S008 full gameplay with this new Judge/default activation is not claimed: S008 is a read-only rules fixture on the certified branch. Automatic migration of all certified Story to new semantics is not performed.
