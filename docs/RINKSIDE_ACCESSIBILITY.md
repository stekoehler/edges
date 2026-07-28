# Rinkside accessibility — sign-off register

*Per-stage checklist for the Rinkside surface. Parallel to [`MATERIAL_ACCEPTANCE.md`](MATERIAL_ACCEPTANCE.md) (visual) and [`ACCESSIBILITY_AUDIT.md`](ACCESSIBILITY_AUDIT.md) (Studio point-in-time audit).*

**Policy home:** [`ACCESSIBILITY.md`](ACCESSIBILITY.md)  
**Build plan:** archived — see [`docs/archive/internal/RINKSIDE_BUILD_PLAN.md`](../../docs/archive/internal/RINKSIDE_BUILD_PLAN.md). Current status: `progress.md`.

**Last updated:** 2026-07-27 (boards UX: map numbers, scrub snap, scroll owners)

---

## Rinkside bar (locked)

Rinkside is **not** Studio shrunk. The accessibility bar differs:

| Dimension | Studio bar | Rinkside bar |
|-----------|------------|--------------|
| Primary input | Keyboard + pointer | **Touch-first** (cold hands, portrait phone) |
| Reading mode | Dense desk | **Glanceable** (1–2 second reads) |
| Touch targets | Large UI scale helps | **≥ 44×44 CSS px** at default Rinkside scale |
| Canvas / map | Rink SVG exception | **Map pane** — same exception; **Sequence** is primary AT path |
| Keyboard | Full workflow target (A11y-B/D) | Partial acceptable; touch + AT paths prioritized |
| Motion | `prefers-reduced-motion` on chrome | Same — transport scrub, pane transitions, playback reveal |
| Certification claim | No WCAG cert for Studio v1 | **Honest partial** — scorecard per journey; exceptions documented |

**Mouse parity rule (shared with Studio A11y-A):** pointer/touch visuals stay as designed; keyboard-only affordances (`:focus-visible`, skip link) are additive.

---

## How to use this doc

1. **Before claiming an RS stage done** — tick the checklist for that stage; record scorecard row.
2. **On gap discovery** — add a finding to §Findings (`A11Y-R###`); link from scorecard.
3. **On ship** — set **Signed off** date + maintainer initial; append summary to `progress.md`.

**Agent rule:** No RS stage is "done" without an updated section here (checkboxes + scorecard).

---

## Journey scorecard (fill as stages ship)

Status key: **Pass** · **Partial** · **Fail** · **N/A**

| Journey step | Keyboard | AT / screen reader | Touch | Overall | Finding(s) |
|--------------|----------|-------------------|-------|---------|--------------|
| Open / load program (RS-0/1) | Partial | Partial | Pass | Partial | Dev file load until RS-6 |
| Read sequence during session (RS-2) | Partial | Pass | Pass | Pass | Row tap-to-seek (RS-4) |
| Glance map while coaching (RS-2) | N/A | Pass | Pass | Partial | A11Y-R01 canvas exception |
| Read general notes (RS-2) | Pass | Pass | Pass | Pass | |
| Compose 1–3 pane layout (RS-3) | Partial | Pass | Pass | Pass | |
| Play / scrub / sync position (RS-4) | Partial | Partial | Pass | Partial | Glide handoff + scrub shipped; map reveal deferred |
| Append live note at boards (RS-5) | Partial | Pass | Pass | Pass | First mutation; export handoff RS-6 |
| Handoff program to phone (RS-6) | | | | | |

---

## RS-0 — Entry scaffold + bundle boundary

**Shipped:** 2026-07-27 (scaffold). **A11y sign-off:** ☑

- [x] `<main>` landmark on Rinkside shell (`RinksideShell.svelte` slot stack)
- [x] Load actions: visible buttons have accessible names; hidden file input has `aria-label` or associated label
- [x] Error messages exposed to AT (`role="alert"` or `aria-live` on load failure)
- [x] No new `svelte-ignore a11y` without documented exception in §Findings
- [x] Rinkside bundle imports read seam only (CI: `scan_rinkside_imports.py`)

**Scorecard (RS-0):** Keyboard Partial / AT Partial / Touch Pass

**Signed off:** 2026-07-27 · **By:** agent (retro)

---

## RS-1 — Read-only projection plumbing

**A11y sign-off:** ☑

- [x] Reactive readout replaced by semantic panes (headings, lists, regions)
- [x] Playhead / active element changes announced (`aria-live="polite"` on transport stub)
- [x] Theme tokens from shared pipeline (contrast inherits from anchor CI where used)

**Scorecard (RS-1):** Keyboard Partial / AT Pass / Touch Pass

**Signed off:** 2026-07-27 · **By:** agent (retro)

---

## RS-2 — The three panes (read-only)

**A11y sign-off:** ☑

### Sequence pane (primary AT path)

- [x] Rows: `aria-label` with **sequence index**, element + time; tap row seeks playhead (RS-4)
- [x] Current element: **non-color cue** (left border + weight, not hue alone)
- [x] Chapter headers: `<h3>` chapter labels
- [x] Inline notes: expandable subsections with `aria-expanded`
- [x] Touch target ≥ 44px row height (or padding to hit area)
- [x] `:focus-visible` ring on keyboard focus (inherits `app.css`); touch tap unchanged
- [x] `prefers-reduced-motion`: current-row highlight transition disabled

### Map pane (canvas exception)

- [x] `role="img"` + `aria-label` summarizing program map (element count / segment)
- [x] **Numbered markers** (1…N) keyed to sequence order — names live in Sequence pane only; active marker emphasized
- [x] **Exception recorded:** A11Y-R01 — no pixel keyboard placement; Sequence is parallel path
- [x] Glance legibility: no overlapping element-code text labels on map (numbered badges)
- [x] `prefers-reduced-motion`: no animated reveal pulses on map

### Notes pane

- [x] Notes text readable at Rinkside default type scale
- [x] Empty state has visible + AT-friendly message
- [ ] Contrast: body text on pane background ≥ 4.5:1 (spot-check)

**Scorecard (RS-2):** Keyboard Partial / AT Pass / Touch Pass

**Signed off:** 2026-07-27 · **By:** agent (implementation); maintainer manual spot-check pending

---

## RS-3 — Pane composition system

**A11y sign-off:** ☑

- [x] Pane picker / layout controls: labeled, ≥ 44px touch targets (`+` header menu + per-pane ↑ ↓ …)
- [x] `⋯` menus portaled to `document.body` (not clipped by pane header `overflow: hidden`)
- [x] Layout mechanic: vertical stack; picker buttons are keyboard-operable
- [x] Landmarks: each visible pane has heading (`Sequence`, `Map`, `Notes`)
- [x] Pinned transport region: `aria-label` on transport bar landmark
- [x] **Scroll ownership:** Map pane `overflow: hidden`; Sequence/Notes scroll with `overscroll-behavior: contain`; sequence auto-scrolls active row on playback
- [x] `prefers-reduced-motion`: pane open/close / reorder transitions gated (no motion on reorder)

**Scorecard (RS-3):** Keyboard Partial / AT Pass / Touch Pass

**Signed off:** 2026-07-27 · **By:** agent (implementation)

---

## RS-4 — Playback + scrub-to-navigate

**A11y sign-off:** Partial (2026-07-27)

- [x] Play/pause: `aria-label` + touch target (compact; scrub row is primary)
- [x] Scrub: `role="slider"` with `aria-valuemin` / `max` / `now`; **≥ 48px** touch hit area (`--rinkside-scrub-hit-min`)
- [x] Scrub thumb visible at rest when track has duration; grows while scrubbing
- [x] Scrub release snaps to nearest element start within 1.5s (`snapTransportSecToEventStart`)
- [x] Keyboard: Arrow = prev/next element start; Shift+Arrow = 1s fine step
- [x] Event boundary ticks on scrub track (visual snap cue)
- [x] Seek announces position change (`aria-live` polite) when scrub completes
- [x] Select sequence row → seeks playback: state sync visible + announced
- [x] `prefers-reduced-motion`: scrub thumb transition gated
- [x] `:focus-visible` on scrub control (keyboard additive; touch unchanged)
- [ ] Map playback reveal / skater pin parity with Studio (deferred)

**Scorecard (RS-4):** Keyboard Partial / AT Partial / Touch Pass

**Signed off:** 2026-07-27 · **By:** agent (partial); maintainer playback spot-check pending

---

## RS-5 — Text live-notes (first mutation)

**A11y sign-off:** ☑ (2026-07-27)

- [x] Note field: `<label for>` + `aria-describedby` on validation errors
- [x] Save / append action: accessible name ("Add note"); success/error in `aria-live` polite region
- [x] Touch keyboard: textarea in compose strip; no focus trap
- [x] Error validation messages associated with field (`aria-describedby` + `role="alert"`)

**Scorecard (RS-5):** Keyboard Partial / AT Pass / Touch Pass

**Signed off:** 2026-07-27 · **By:** agent (implementation); maintainer boards session spot-check pending

---

## RS-6 — Handoff + offline

**A11y sign-off:** ☐

- [ ] QR / file handoff UI: instructions readable by AT; errors in live region
- [ ] Offline state announced (`role="status"`) when network unavailable
- [ ] Loading / sync progress not silent (status region or progressbar pattern)

**Scorecard (RS-6):** Keyboard _ / AT _ / Touch _

**Signed off:** — · **By:** —

---

## Locked exceptions (Rinkside)

| ID | Surface | WCAG area | Constraint | Mitigation | Status |
|----|---------|-----------|------------|------------|--------|
| A11Y-R01 | Map pane | 2.1.1 Keyboard | Canvas/SVG; glance-only at boards | **Sequence pane** lists elements with playback sync; map has `role="img"` summary | Locked at RS-2 design |

Add rows as exceptions are discovered. Do not ship undocumented canvas tiers.

---

## Findings register (Rinkside)

| ID | Sev | RS | WCAG | Summary | Status |
|----|-----|-----|------|---------|--------|
| — | — | — | — | *No open findings yet* | — |

**ID prefix:** `A11Y-R###` — keeps Rinkside findings separate from Studio `A11Y-00N`.

---

## Automated gates (current + planned)

| Gate | Scope | Records |
|------|-------|---------|
| `scan_rinkside_imports.py` | Bundle boundary | No mutation imports |
| No new `svelte-ignore a11y` | Rinkside PRs | Guardrail — document exceptions |
| Shared focus tokens (Studio A11y-A) | `app.css` / `buildTheme.ts` | Keyboard rings available to Rinkside bundle |
| Playwright + axe (A11y-E) | Post Studio A–D | Critical violation CI fail — **deferred** |

Manual sign-off in this doc remains authoritative until A11y-E ships.

---

## Cross-links

- Studio audit + remediation backlog: [`ACCESSIBILITY_AUDIT.md`](ACCESSIBILITY_AUDIT.md)
- Studio phased program: [`ACCESSIBILITY.md`](ACCESSIBILITY.md) §Phased program
- Touch / density: [`UI_SCALE.md`](UI_SCALE.md) (Studio); Rinkside uses fixed phone scale (document in RS-2 sign-off)
