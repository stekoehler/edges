# Rinkside accessibility — sign-off register

*Per-stage checklist for the Rinkside surface. Parallel to [`MATERIAL_ACCEPTANCE.md`](MATERIAL_ACCEPTANCE.md) (visual) and [`ACCESSIBILITY_AUDIT.md`](ACCESSIBILITY_AUDIT.md) (Studio point-in-time audit).*

**Policy home:** [`ACCESSIBILITY.md`](ACCESSIBILITY.md)  
**Build plan:** [`RINKSIDE_BUILD_PLAN.md`](RINKSIDE_BUILD_PLAN.md)

**Last updated:** 2026-07-27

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
| Open / load program (RS-0/1) | | | | | |
| Read sequence during session (RS-2) | | | | | |
| Glance map while coaching (RS-2) | | | | | |
| Read general notes (RS-2) | | | | | |
| Compose 1–3 pane layout (RS-3) | | | | | |
| Play / scrub / sync position (RS-4) | | | | | |
| Append live note at boards (RS-5) | | | | | |
| Handoff program to phone (RS-6) | | | | | |

---

## RS-0 — Entry scaffold + bundle boundary

**Shipped:** 2026-07-27 (scaffold). **A11y sign-off:** ☐

- [ ] `<main>` landmark on Rinkside shell (`RinksideApp.svelte`)
- [ ] Load actions: visible buttons have accessible names; hidden file input has `aria-label` or associated label
- [ ] Error messages exposed to AT (`role="alert"` or `aria-live` on load failure)
- [ ] No new `svelte-ignore a11y` without documented exception in §Findings
- [ ] Rinkside bundle imports read seam only (CI: `scan_rinkside_imports.py`)

**Scorecard (RS-0):** Keyboard _ / AT _ / Touch _

**Signed off:** — · **By:** —

---

## RS-1 — Read-only projection plumbing

**A11y sign-off:** ☐

- [ ] Reactive readout (`<dl>` / headings) uses semantic structure — not div-only status
- [ ] Playhead / active element changes announced (`aria-live="polite"` region) when debug UI replaced by real panes
- [ ] Theme tokens from shared pipeline (contrast inherits from anchor CI where used)

**Scorecard (RS-1):** Keyboard _ / AT _ / Touch _

**Signed off:** — · **By:** —

---

## RS-2 — The three panes (read-only)

**A11y sign-off:** ☐

### Sequence pane (primary AT path)

- [ ] Rows: native `<button>` or `<a>` with accessible name (element label + position context)
- [ ] Current element: **non-color cue** (weight, icon, border — not hue alone)
- [ ] Chapter headers: heading level or `aria-labelledby` region
- [ ] Inline notes: expandable subsections with `aria-expanded`
- [ ] Touch target ≥ 44px row height (or padding to hit area)
- [ ] `:focus-visible` ring on keyboard focus; touch tap unchanged
- [ ] `prefers-reduced-motion`: current-row highlight transition disabled

### Map pane (canvas exception)

- [ ] `role="img"` + `aria-label` summarizing program map (element count / segment)
- [ ] **Exception recorded:** A11Y-R01 — no pixel keyboard placement; Sequence is parallel path
- [ ] Glance legibility: path/stroke contrast on phone viewport (manual spot-check)
- [ ] `prefers-reduced-motion`: no animated reveal pulses on map

### Notes pane

- [ ] Notes text readable at Rinkside default type scale
- [ ] Empty state has visible + AT-friendly message
- [ ] Contrast: body text on pane background ≥ 4.5:1 (spot-check)

**Scorecard (RS-2):** Keyboard _ / AT _ / Touch _

**Signed off:** — · **By:** —

---

## RS-3 — Pane composition system

**A11y sign-off:** ☐

- [ ] Pane picker / layout controls: labeled, ≥ 44px touch targets
- [ ] Layout mechanic (stack / split / swipe): keyboard alternative **or** documented deferral in §Findings
- [ ] Landmarks: each visible pane has `aria-label` or heading (`Sequence`, `Map`, `Notes`)
- [ ] Pinned transport region: `aria-label` on transport bar landmark
- [ ] `prefers-reduced-motion`: pane open/close / reorder transitions gated

**Scorecard (RS-3):** Keyboard _ / AT _ / Touch _

**Signed off:** — · **By:** —

---

## RS-4 — Playback + scrub-to-navigate

**A11y sign-off:** ☐

- [ ] Play/pause: `aria-label` + ≥ 44px control
- [ ] Scrub slider: native `<input type="range">` or full ARIA slider pattern (`aria-valuemin/max/now`, `aria-valuetext` with time)
- [ ] Seek announces position change (`aria-live` polite) when scrub completes
- [ ] Select sequence row → seeks playback: state sync visible + announced
- [ ] `prefers-reduced-motion`: no marquee / animated playhead width tween
- [ ] `:focus-visible` on transport controls (keyboard additive; touch unchanged)

**Scorecard (RS-4):** Keyboard _ / AT _ / Touch _

**Signed off:** — · **By:** —

---

## RS-5 — Text live-notes (first mutation)

**A11y sign-off:** ☐

- [ ] Note field: `<label for>` or `aria-labelledby` — **required** (first mutation must model forms correctly)
- [ ] Save / append action: accessible name; success/error in `aria-live` region
- [ ] Touch keyboard: field does not trap focus; dismiss path clear
- [ ] Error validation messages associated with field (`aria-describedby`)

**Scorecard (RS-5):** Keyboard _ / AT _ / Touch _

**Signed off:** — · **By:** —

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
