# Composer work-package — Storage keystone verification

**Goal: close the three data-safety cases the keystone report flagged as implemented-but-not-verified,
so the durability work is *proven* and not just written — the bar for shipping the static deploy.**

**This is primarily a verification/test package, not a feature build.** The expected shape is: add the
missing tests and harness, run them, and fix only what the tests reveal is actually broken. If the code
is already correct, the deliverable is the passing tests that prove it. Do NOT refactor or extend the
keystone beyond what a failing test requires.

---

## Why this, why now

The storage keystone (STORAGE_KEYSTONE_REPORT.md) is complete and CI-green, and it fixed the two live
data-loss traps (browser-only "Saved", single-slot overwrite). But the report was honest that three
data-safety cases are **implemented and spec-honored but not automatically verified**:

1. **Crash mid-write corrupting the file** — "spec-honored via `createWritable` replace semantics + LKG,
   no crash-injection test." This is the **highest-consequence** unverified case: it's the one path
   where a bug corrupts a coach's *actual `.edges` file on disk*, not just a recoverable cache.
2. **File moved / re-pick** — "implemented; manual move test recommended."
3. **Safari/Firefox fallback** — "reasoned; manual spot-check pending."

The maintainer has decided to **hold the static deploy until durability is verified** — "solid" means
verified, not merely implemented. This package is that verification. The invariant remains: **the file
is the source of truth; IndexedDB is a labeled recovery cache only.** These tests exist to prove the
invariant holds under failure, not to change it.

---

## What to do

### 1. Crash-mid-write safety (the priority)

Prove that an interrupted or failed write to the bound `.edges` file **cannot leave the coach's file
corrupted or truncated** — the previous good contents must survive, and last-known-good recovery must
work.

- Add an automated test that **injects failure** into the write-through path at the dangerous moments:
  after the writable is opened but before content is fully written; mid-write; and before
  close/commit. Simulate the failure (throw / abort / reject) rather than needing a real OS crash — the
  point is to prove the *code path* is safe, i.e. that a partial write never replaces good content.
- Verify: after an injected mid-write failure, re-reading the file yields **either** the complete old
  content **or** the complete new content — never a partial/corrupt file. Confirm the last-known-good
  path restores correctly.
- If the current `createWritable`/replace approach turns out **not** to guarantee this (e.g. if it
  truncates before writing), that's a real bug — **report it prominently and fix it** to honor the
  recovery contract (atomic replace, never partial). If it does guarantee it, the passing test is the
  deliverable.
- Note honestly in the report what the test *can* and *cannot* simulate (a true power-loss OS crash is
  not reproducible in a test harness; what you're proving is that the application-level write path is
  ordered so no partial replace occurs).

### 2. File moved / deleted / re-pick

Turn the "manual move test recommended" into an automated or scripted verification:

- Simulate the bound file handle becoming invalid (moved/deleted → `NotFoundError`) and verify the app
  enters the `file_missing` state, surfaces the relocate flow, and after re-pick **rebinds correctly**
  and resumes write-through to the new location — without losing the in-memory program.
- Verify permission-revoked → `file_permission_needed` → in-app re-auth path (permission is only
  requested on user click, never from autosave).
- Where a real filesystem move can't be simulated in the harness, script the closest equivalent and
  **state what still needs a one-time manual check**.

### 3. Safari/Firefox fallback

Verify (or script, or at minimum produce a concrete manual checklist for) the no-FSAA path:

- With FSAA feature-detection forced off, confirm the app presents **honest** durability states
  (recovery-only / not-saved-to-file) and **never** shows "Saved to your file", and that Share→Download
  remains a working handoff path.
- Confirm the gentle Chrome/Edge nudge appears and is non-blocking (no gate).
- If this genuinely can't be automated in the current harness, deliver a **precise manual test
  checklist** (exact steps + expected states) rather than hand-waving — the maintainer can then run it
  once on real Safari/Firefox.

---

## Out of scope

- Any new durability feature (persistent-storage, coach-settings export, PWA) — separate packages.
- The library UI, manifest pass, static-deploy config, error boundary.
- Refactoring the keystone modules beyond what a failing test forces.
- Changing the invariant, the durability states, or the seam design.

If a test reveals a problem that needs more than a localized fix, **stop and report** with options
rather than expanding this package into a rebuild.

---

## Working method

- Small green commits; CI green throughout including TES 30.80 parity.
- Prefer real assertions over smoke checks. Where the harness can't reach a real browser/OS behaviour,
  say so explicitly and provide the manual checklist rather than claiming coverage you don't have.
- Report-don't-fix for anything outside the three cases. Stop-and-report over silent workarounds.

---

## Definition of done

1. An automated crash/failure-injection test proves the write-through path cannot leave a partial/
   corrupt file, and last-known-good recovery works. (Or: a real bug found here is reported and fixed,
   with the test then passing.)
2. File moved/deleted/permission-revoked → recover/relocate/rebind is verified by test or script,
   with any residual manual step named precisely.
3. The Safari/Firefox no-FSAA fallback is verified or covered by a precise manual checklist; honest
   states confirmed, "Saved to your file" never shown, download path works.
4. CI green including TES parity.
5. A written report: what's now automatically covered; what each test actually proves vs. can't
   simulate; any bug found and fixed; and the exact manual checks (if any) still needed before deploy.

---

## Note

This is the gate before the static deploy ships to real coaches. The point is not volume of tests — it's
**honest confidence** that a coach cannot lose or corrupt a program under the failure modes we can
foresee. A clear "here's what's proven, here's the one manual check still needed" is a better outcome
than tests that assert less than they appear to.