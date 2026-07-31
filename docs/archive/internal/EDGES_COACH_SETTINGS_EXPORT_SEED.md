# EDGES — Coach-settings export/import: plan seed

*A seed, not a build spec. Frames the feature, records what's decided, surfaces the forks that need
Stefan's calls, and names the one real risk. This is a durability mitigation: the portable, owned home
for per-device settings that otherwise vanish on a browser wipe or device switch.*

---

## Why this exists

Per-device settings (theme, panes/dock layout, coach prefs, glyphs, durations, custom compliance
templates, etc.) live in browser storage **by design** — that local-only residence is exactly what
gives EDGES free multi-coach isolation on a shared static host. But it means those settings:

- **vanish on a browser-data clear or device loss** (same exposure class the keystone fixed for
  programs — but settings have no `.edges` file to fall back on), and
- **don't travel** to the coach's other devices (laptop → phone → rink computer).

A settings export/import gives that state a **durable, portable, owned artifact**. It also delivers two
things for free: **device migration**, and the honest **"no accounts" answer** — a coach *is* their
settings file, which they own and carry, with no server holding anything.

---

## Already decided (do not relitigate)

- **This carries ONLY true per-device display preferences — never document data.** The sorting rule is
  the hard boundary: anything that changes a program's content or a verdict lives in `.edges`, not here.
  A settings bundle with program data in it would be a category error.
- **No accounts, no backend, no sync.** This is a file a coach exports and imports, same pattern as
  `.edges`. It is explicitly the *alternative* to accounts, not a step toward them.
- **Settings are coach-local** — this feature makes them portable, it does not move them into any
  program or any server.

---

## What's in scope to include (needs confirmation — fork 1)

From the audit, the per-device settings that exist today live across several `localStorage` keys:
theme/appearance (+ user-saved theme bundles), coach prefs (studio config, durations, glyphs, shortcuts,
**custom compliance profile templates**), pane + dock layout, ISU profile sign-off state, and the
athlete/roster/consent blob.

Two of these need a deliberate call rather than a default:

- **Custom compliance profile templates.** These sit in coach prefs today, but they're *nearly* document
  data — a coach's authored federation rules. Are they a "setting" that travels in the settings bundle,
  or do they belong with the (separate, planned) compliance-profile system? Leaning: they're closer to
  authored content than display prefs, so **maybe out** of a pure settings export — but flag for Stefan.
- **Athlete/roster/consent.** This is the split-brain the audit flagged (athlete lives in localStorage,
  not reliably in `.edges`). Is athlete roster a per-device *setting*, or is it skater data that should
  travel with programs? It's arguably neither cleanly. Leaning: **out** of the settings bundle (it's not
  a display preference), but this is exactly the kind of thing to decide, not assume.

Everything unambiguous — theme, layout, glyphs, durations, shortcuts, UI prefs — is clearly **in**.

---

## The open forks (need Stefan's calls before a build spec)

1. **Bundle scope** (above): custom compliance templates in or out? Athlete/roster in or out? These are
   the two ambiguous members; the rest is settled by the sorting rule.

2. **Import merge behaviour.** When a coach imports a settings file onto a device that *already* has
   settings, what happens?
   - **Replace all** — the imported file wins, wholesale. Simple, predictable; loses any local-only
     tweaks.
   - **Merge** — imported values overlay existing, per-key. Flexible; but "merge" raises "which wins on
     conflict?" and can produce a Frankenstein state.
   - **Preview + choose** — show what's in the file, let the coach apply all or pick sections.
   Leaning **replace-all for v1** (it's the disaster-recovery and device-migration case — you *want* the
   file to win), with a clear "this will replace your current settings" confirm. Merge/preview is a later
   refinement if coaches ask.

3. **Versioning of the settings bundle.** Same principle as `.edges`: stamp a schema version + writing-app
   version, additive-only, forward-compatible, graceful on older/newer. A settings file a coach made
   months ago must still import. This is non-negotiable given the format-versioning doctrine — calling it
   out so it's built in from the start, not retrofitted.

4. **Auto-export / reminders?** Should EDGES nudge a coach to re-export settings after significant
   changes (like the program backup nudge), or is it purely manual? Leaning: **manual for v1**, a simple
   export/import pair in the config surface; nudges later if worth it.

5. **File format & extension.** A distinct extension (e.g. `.edges-settings` or similar) vs. a generic
   `.json`. Leaning: a **distinct, recognizable extension** so it's never confused with an `.edges`
   program — the two must be unmistakable on disk and on import (importing a program as settings, or vice
   versa, must fail clearly, not silently do something weird).

---

## The one real risk (learn from the library bug)

The library just shipped a bug where a **non-cloneable `FileSystemFileHandle` leaked into an IndexedDB
write** — a serialization boundary violation. A settings *export* is the same class of hazard in a
different place: it serializes a pile of app state to a file, and if any non-serializable or
device-specific junk gets swept in (handles, functions, absolute paths, session-only state), the export
is corrupt or the import mis-applies.

**So the export must be built as a deliberate allow-list of known, serializable, portable fields — never
a "dump everything in localStorage" blob.** Dumping everything would (a) risk sweeping in the same class
of non-portable object, and (b) violate the sorting rule by accident. Each field is included on purpose,
by name, with a defined type. This also makes fork 1 (scope) mechanically enforced rather than a matter
of what happened to be in storage.

---

## Dependency note

This feature is cleaner **after** the coherent preferences layer (the config surface was meant to gain
per-setting policy metadata — each pref declaring local-vs-document). If that layer existed, the settings
export would be "serialize everything tagged coach-local," and the allow-list would be automatic. Since
that layer isn't built yet, this feature can either:
- **(a)** proceed now with a hand-maintained allow-list (faster, but the list must be kept in sync as
  settings are added), or
- **(b)** wait for / bundle with the preferences-layer work (cleaner, more work up front).

Worth a Stefan call: ship the export now with an explicit allow-list, or do the preferences layer first
so export falls out of it? Leaning **(a)** — it's a durability mitigation that a coach benefits from
before deploy, and the allow-list is honest work that the preferences layer can later absorb.

---

## Suggested approach

1. **Narrow read-only audit** (small): confirm the exact current set of per-device setting keys and
   their shapes, whether any contain non-serializable/device-specific values, and where import would
   apply them. (The config audit already covered much of this — this is a focused confirmation, may not
   need a full pass.)
2. **Stefan settles the forks** (most have leanings above).
3. **Work-package:** allow-list export → versioned settings file (distinct extension) → import with
   replace-all + confirm → round-trip test (export → wipe → import → settings restored) as the core
   deliverable.

---

## Guardrails for whoever builds it

- **Allow-list, not a storage dump.** Every exported field included by name and type. No blind
  serialization of localStorage/IndexedDB.
- **Never include document data** (sorting rule) — no program content, no verdicts.
- **Version the bundle** (schema + app version, additive-only, forward-compatible).
- **Distinct file type** — a settings file and an `.edges` program must be unmistakable; importing the
  wrong one fails with a clear message, never a silent misapply.
- **Round-trip test is the core deliverable**: export → clear browser data → import → settings genuinely
  restored, and nothing non-portable broke the export.
- Import replace-all must **confirm** before overwriting existing settings.

---

## Not in this feature (scope boundary)

- No accounts, backend, or sync (this is the *alternative* to those).
- No document/program data (sorting rule).
- No auto-export/nudges in v1 (manual export/import only).
- No cross-coach settings sharing (it's personal, portable state — not a collaboration feature).
