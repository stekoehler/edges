# EDGES — Library UI: plan seed

*A seed, not a build spec. It frames the surface, records what's already decided, surfaces the open
forks that need Stefan's calls, and names the dependencies + the audit that should precede a Composer
work-package. The library is the last major piece of Studio productization before deploy — the front
door a coach arrives at.*

---

## What the library is

The **no-program-loaded / landing surface** — what a coach sees on arrival, and how they open, switch,
and organize their programs. Today EDGES has only a 3-action Welcome launcher (New / Open / Sample) and
no concept of a program list, recents, or vault. The keystone made programs individually addressable by
`documentId` and file-backed; the library is the surface that turns that foundation into something a
coach navigates.

**Why it's the front door, and why it matters:** "accessible app" isn't true until a coach can arrive,
see their work, and get into it. Hosting gets them to a URL; the library is what greets them there. Its
empty state is also the product's true first impression and first-run onboarding.

---

## Already decided (do not relitigate)

- **Library = vault folder + recents.** A coach points at a vault folder (their `.edges` files) and
  also gets a recents list for quick access.
- **Vault folder is the source of truth; recents is a convenience cache over it** — never authoritative,
  allowed to be stale, always reconciled against the actual folder. (Consistent with "the file is the
  standard" and the keystone's file-primary model.)
- **Organize grouped by skater.**
- **Empty state = true first-run onboarding** — create the first program, or import a received `.edges`.
- **Local-only.** No cloud library in v1 (per HOSTING doc). No accounts.
- **Library layout/prefs are coach-local display state** — they stay with the coach, not in any
  `.edges` file (sorting rule).

---

## The open forks (need Stefan's calls before a build spec)

1. **Stale-recents UX.** A recents entry points at a file the coach moved/renamed/deleted outside EDGES.
   What happens: greyed-out "can't find" entry / silent removal / offer-to-relocate? (Leaning
   offer-to-relocate, mirroring the keystone's existing file-missing relocate flow — reuse it, don't
   reinvent.)

2. **Vault scope: one folder or many?** Does a coach have a single vault folder, or can they register
   several (e.g. one per season, or a shared-club folder + a personal one)? Single is simpler and enough
   for v1; multiple is more flexible but adds management UI. **Leaning single for v1.**

3. **Directory access vs. per-file, given the Chromium constraint.** True folder-as-vault needs
   `showDirectoryPicker` (Chromium-only; the keystone did per-file handles, not folder-level). So the
   full vault experience is Chromium-first, like write-through. **Open question: what's the
   Safari/Firefox library?** Options: (a) recents-only (no folder listing) on non-Chromium — a coach
   there opens files one at a time and the recents list is their "library"; (b) a manual "add these
   files" list. **Leaning (a)** — it degrades honestly and reuses the recents surface as the fallback
   library. This mirrors the durability Chromium-first decision.

4. **What a program row shows.** Title, skater, season at minimum (needs the manifest metadata — see
   dependencies). Also: last-modified? A thumbnail/preview of the rink map? Compliance status?
   **Leaning: title + skater + season + last-modified for v1; preview/compliance later** (preview needs
   a render path, compliance needs opening the file — both heavier).

5. **Grouping/sorting affordances.** Group-by-skater is decided; within that, sort by recent /
   alphabetical / season? How much control in v1 vs. a sensible default? **Leaning: one sensible default
   (recent within skater), minimal controls, expand later.**

6. **Does opening the library interrupt an open program?** If a coach is editing and opens the library
   to switch, how does the current program's state get preserved? (The keystone made this safe —
   per-`documentId` cache, no silent overwrite — but the library UX should make switching feel safe,
   not just be safe.)

---

## Hard dependency: the manifest metadata pass

**Group-by-skater and program rows need skater/season readable from the manifest WITHOUT fully opening
each file.** Today only `title` is manifest-readable; skater/season need a full parse (the audit
confirmed this). Listing a vault of many programs by fully parsing each is slow and fragile.

So the manifest metadata pass is a **prerequisite, not a companion** — it should land before or with the
library. It was already filed as "fold into one manifest/schema pass" (skater/season manifest metadata +
UUID + createdBy/lastModifiedBy + schema-version stamp + drift fix + live-notes home). The library needs
specifically: **skater + season promoted to manifest-level, and a TS manifest-only reader** (the audit
found the app always does a full parse; Python has manifest helpers, TS doesn't).

**Sequencing implication:** the library work-package likely splits into (a) the manifest metadata +
manifest-only-reader enabling pass, then (b) the library UI on top. Same shape as every other
foundational-then-visible sequence in this project.

---

## What it sits on (already built)

- Keystone: `documentId` addressability, file bindings, the `documentStorage` seam, the file-missing/
  relocate flow (reuse for stale recents), honest durability states (surface these in the library row so
  a coach sees "saved to file" vs "recovery only" per program).
- `WelcomeScreen` exists as the empty/launcher surface to evolve into the library.
- The design language / theme system and overlay patterns from the config surface.

---

## Suggested approach (the usual pattern)

1. **Read-only Composer audit first** — narrow, on: the current `WelcomeScreen` + open/switch flow; what
   the manifest-only reader needs; how `showDirectoryPicker` would integrate with the existing per-file
   handle model; and whether recents infrastructure exists at all or is greenfield. (Confirms the split
   and surfaces anything we're assuming.)
2. **Stefan settles the six open forks** (most have a leaning above).
3. **Manifest metadata + manifest-only-reader work-package** (the enabling pass).
4. **Library UI work-package** on top: vault pick (Chromium) + recents (all browsers), group-by-skater,
   program rows, empty-state onboarding, safe switching, stale-entry handling.

---

## Guardrails for whoever builds it

- Vault is source of truth; recents is a reconciled cache — never let recents become authoritative.
- Library layout/sort/vault-location are coach-local prefs (don't write them into `.edges`).
- Chromium-first for the full folder vault; the non-Chromium library degrades honestly (recents-based),
  never pretends to a capability it lacks — mirrors the durability decision.
- Reuse the keystone's relocate/file-missing flow for stale entries; don't build a second one.
- Surface per-program durability state honestly in the row (saved-to-file vs recovery-only).
- The empty state is onboarding — it's the first impression; treat it as a designed moment, not a
  fallback.

---

## Not in this surface (scope boundary)

- No cloud/synced library (deferred with the backend).
- No accounts.
- No compliance status or map preview in the row for v1 (later enhancements).
- No multi-vault management if fork #2 lands on single-vault.
- Rinkside and the coach export projection are separate surfaces, not library concerns.
