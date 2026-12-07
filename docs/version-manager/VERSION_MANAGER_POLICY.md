# Eigo DE Quest — Independent Version Manager V1

Established: 2026-12-08 JST. Governing ledger: [VERSION_REGISTRY.json](./VERSION_REGISTRY.json).

## 1. Separation of authority

| Role | May do | Must NOT do |
|---|---|---|
| Director | Approve story/specification, explicitly authorize Production merge | Need not inspect every implementation step |
| PM | Schedule work, instruct Codex, track issues | Declare a new certified engine, rewrite this registry without evidence |
| Codex / Work | Implement on isolated work branches, show tests and fixed SHAs | Change certified base silently, overwrite Production |
| **Independent Version Manager** | Compare exact Git blob IDs, audit target SHA/branch/CI/QA status, block a version promotion, report divergence | Author new gameplay, certify QA itself, merge, infer PASS from own tests |
| Independent QA Lab | Perform functional independent verification, sign PASS for exact SHA | Merge without Director approval |

The manager is an **independent control function**, not a general PM, developer or QA. Every report must identify the actual repository, SHA, source of QA approval, changed protected paths and current gate state.

## 2. Immutable rules

- Production: `s005-fixed-195-stage-clean-test` must not be merged or directly modified by automation.
- Certified V2 PR #61 SHA: `c8ec26ecdc9a91961b2d9c7077a44928ad701299`.
- Certified Pico Support V2 PR #59 SHA: `a870dd1ddf49c4513cf5b438f73b879befa67a0f`.
- Failed PR #64 SHA `2e73dbd76dc280dfcfae205dd4f62a15cf5736f3` must never become a fallback baseline.
- The certified code is protected by the exact Git blob IDs in the registry (not by text labels, PR titles or implied PASS).
- Story S008 and Mistfang remain isolated candidate assets until their separately required QA; import must not change certified engine bytes.
- Audio/Voice and S001–S004 stay frozen.
- No test assertion or LOCK relaxation to fabricate success.
- A new certified SHA must come **after** independent QA PASS for exact SHA and recorded Director approval where required, never from PM/Codex alone.

## 3. Gate outcomes

**BLOCK**: unauthorized modifications to certified blob SHA, mixing rejected runtime, unapproved Production merge, tampered tests/LOCK intended to bypass protection, forged certification.

**HOLD**: candidate with incomplete QA/evidence, Director playback FAIL, unclear loaded SHA, uncertain requirements.

**PASS (already certified only)**: unchanged known certified blob/commit, independently signed QA outcome within its original scope; never infer newly tested Story PASS from engine PASS.

Each check emits `path, expected_blob, observed_blob, branch, commit, decision`. The authoritative immutable comparison is `git rev-parse <certified_SHA>:<path>` to `git rev-parse HEAD:<path>`.

## 4. Development flow without blocking Story creation

1. Establish new Story branch from certified PR #61. Keep `unified.js/css/html`, `runner.cjs`, `quest-v2.browser.js`, `communication.cjs`, and `speech-browser.cjs` byte-identical.
2. Only introduce separately approved Story/Graphic files. S008 must be checked independently from Mistfang battle.
3. Run branch guard and existing regression CI. When the guard blocks, **revert the unauthorized diff**, not patch the certified engine.
4. QA checks the original supported entry point/URL and tests real button clicks, including ［冒険に戻る］, without conflating the mocked-ASR pass with a Director device pass.
5. Only after independent QA records a fixed SHA PASS should a Director playback link be offered.
6. Version Manager can recommend promotion but never automatically change its own registry or merge.

## 5. Enforcement limitations

The registry and workflow are **committed controls**, not a hardware-level lock. An editor with repository write rights can alter files or bypass CI unless GitHub branch protection/rulesets require the guard and disallow bypass. An administrator must enable required status checks and review policies on the relevant protected branches. Until that setting is confirmed, security status is **DETECTION ONLY**, not guaranteed prevention.

In addition, GitHub Actions scheduled workflows run from the repository default branch, so a schedule placed only on a side branch is not an active default-branch scheduler. A separate ChatGPT Version Manager scheduled monitor requires an available automation slot; creation was declined because five active automation tasks already exist. No existing task should be silently disabled.

## 6. Current state

The new restoration branch `recovery/v2-certified-pr61-20261208` and this registry are on a candidate branch; this is **not** a completed S008 recovery. PR #64 Director FAIL remains. PM should not ask Director to retest until independently verified.
