# Eigo DE Quest — Version Manager V1 (PR #61 baseline)

**Exact origin:** PR #61 commit `c8ec26ecdc9a91961b2d9c7077a44928ad701299`. This tool branch is created directly from that commit, **not** from Production.

**Purpose:** separate certified reference commits, contracts and unapproved candidates; never mistake CI PASS for independent QA PASS.

## Usage
From the repository root with Node 18+ and Git:
```sh
node tools/version-manager/version-manager.mjs status
node tools/version-manager/version-manager.mjs verify
git fetch origin
node tools/version-manager/version-manager.mjs check c8ec26ecdc9a91961b2d9c7077a44928ad701299 HEAD
```

- `status` shows exact immutable commit IDs and authority, without asserting an unverified HEAD.
- `verify` validates registry structure and reports whether each commit object is available **locally**; unavailable objects are not automatically invalid.
- `check BASE HEAD` uses git merge-base diff and **fails closed** for any runtime, Story, Graphic, Audio, tests, or other product change; only `tools/version-manager/` and `docs/version-manager/` are in initial scope. Also blocks modifications to `versions.json` on a checked PR. No automatic rollback, merge, force push or promotion.

## Governance
1. Certified S005–S007 engine reference is `c8ec26ecdc9a91961b2d9c7077a44928ad701299`, scoped to the non-audio common engine. This is **not** an unconditional release permission.
2. PR #64 V3 `2e73dbd76dc280dfcfae205dd4f62a15cf5736f3` is an unapproved candidate; independent QA and Director both HOLD. Don't overwrite certification with this.
3. Only independent QA Lab may provide final PASS tied to **exact SHA and scope**; only Director may approve Production integration. No self-certification by implementers.
4. A future product PR is deliberately blocked by this initial tool; its authorization and checks must be independently reviewed rather than bypassing locks. Existing QA/CI and lock checks remain unchanged.
5. Production branch protection, required checks, CODEOWNERS and repository permissions must be configured on GitHub before this can *prevent* unauthorized merges. A script stored on a branch alone cannot enforce repository permissions.

## V1 limitation
This is a **read-only ledger + local change gate**, not yet a GitHub-enforced global guard. It never edits project artifacts and never certifies a candidate. The project must keep a separate immutable QA evidence record and configure branch rules for an enforceable release gate. No existing workflows or product files have been changed.
