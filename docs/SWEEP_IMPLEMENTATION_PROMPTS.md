# EDGES — Consistency Sweep: Implementation Prompts (for composer agent)

*Source of findings: AUDIT_BUILDER_TABS.md. This doc turns them into ordered, self-contained
implementation batches. Do batches IN ORDER. Each batch ends CI-green (`ci_gate.py` + `npm run check`)
before the next starts. Do NOT combine batches — a regression in one must not hide in another.*

**Global rule for every batch:** as you fix, produce a short deviation list (found → canonical → fixed)
and, wherever you replace a repeated literal, introduce a shared token / helper so the drift cannot
silently return. Prefer tokens over per-component literals.

---

## BATCH 1 — Foundational tokens (do FIRST; everything else depends on these)
**Goal:** lock the canonical values the rest of the sweep conforms to. No visual redesign — just define
and centralize.

1. **Control height + radius + vertical padding.** Define ONE canonical height for primary inputs
   (select / text / number), one for buttons, one for chips; one border-radius; one control vertical
   padding. Put them in `app.css` tokens (or the existing token module). Do not apply yet — just define.
2. **Two label tiers.** Define exactly two: (a) SECTION HEADER = small-caps, letter-spaced, muted;
   (b) FIELD LABEL = sentence-case. Tokens/classes for each.
3. **Spacing scale.** Confirm/define a 4/8/12/16 scale; expose as tokens. Everything later uses only these.
4. **Color token drift (from COLOR_TOKENS.md known gaps):** consolidate `--track-*` vs `TRACK_LANES`
   to one source; define `--warn`; tokenize hardcoded status colors and the forest/teal roster greens.
**Done when:** tokens exist and CI green. No component changes yet.

---

## BATCH 2 — Apply the two rules across the surface (the bulk of the sweep)
**Goal:** make every surface conform to Batch 1 tokens. This is mechanical.

**Rule A — kill stacked-sublabel height mismatches** (get secondary text off its own line):
- Spins builder tab: `[F fly-in]` / `[C chg foot]` two-line chips → single-height; move "fly-in" /
  "chg foot" to tooltip or inline suffix.
- Roster grid cells (Athlete tab): known cells stack `75%` under the code → move success-rate to a
  corner badge or hover so all grid cells are uniform height.
- Result: all builder controls + all roster cells share ONE height.

**Rule B — apply the two label tiers everywhere:**
- Audit every section header vs field label across Context (Athlete/Program/Config), Design builder
  tabs, Protocol inspector.
- Demote Program tab's `SEGMENT` / `DISCIPLINE` / etc. from header-styling to FIELD-LABEL styling
  (they're field labels, not sections).
- Confirm Protocol inspector already follows the two tiers (it appears to — verify).

**Also in Batch 2 (control conformance):**
- Every builder tab row (Jumps/Spins/Steps/Expression/PCS) conforms to the canonical control height +
  padding. Verify PCS fields, Expression dropdown+duration, Steps toggles all match.
- **Spins density:** group the 8 controls into clusters — position (USp/LSp/CSp/SSp/CoSp) | features
  (F/C) | level (0/B/1/2/3/4) — with small gaps, so it reads as 3 groups, not one strip.
**Done when:** stacking each builder tab / context tab would line up horizontal rules; CI green.

---

## BATCH 3 — The two genuine bugs (independent of Batch 2; can run parallel but commit separately)
1. **P1 — decimal separator (highest-priority bug).** Inspector + context-menu numeric fields show
   comma decimals (`1,3`, `10,3`) while Protocol table + forecast show period (`1.30`, `16.33`) — the
   SAME value renders two ways on one screen. Route inspector + context-menu numeric fields through the
   SAME `formatNumber.ts` formatter as everything else. Lock TWO-decimal precision everywhere BV/scores
   appear. Add a test asserting one value renders identically across inspector, table, forecast.
2. **C3 — enum slug in textbox.** Config "Data source" shows raw `coach-manual` in a text input.
   Replace with a labelled select ("Coach (manual entry)") or a read-only display. Never an internal
   hyphenated token in a free-text field.
**Done when:** no comma/period mismatch anywhere; no raw enum slugs in inputs; CI green.

---

## BATCH 4 — Quick nits (fast, low-risk; bundle at the end)
1. **Duplicate helper text:** roster "Click toggles known / not known…" appears at BOTH the Jumps grid
   header and the pane bottom. Remove one.
2. **Ruleset id truncation:** "ISU.SINGLES.2026-27.INTERMEDIAT…" cuts mid-word — truncate on a segment
   boundary or reveal full id on hover.
3. **Compliance duration decimals:** `157.597s` shows 3 decimals; trim to 1–2 to match the rest.
4. **Secondary button styles:** confirm `Load demo` / `Import profile…` / `Revoke consent` share one
   weight/style.
5. **VERIFY (may need no change):** optimizer advisor low-confidence rows must be VISUALLY muted/hollow,
   not only distinguished behind the `conf` toggle (per OPTIMIZER_UI_PLAN — thin-data Δ must not look
   as solid as well-sourced Δ). If already done, note and skip.
**Done when:** CI green.

---

## BATCH 5 — P2: element editing → Design conditional surface (IA CHANGE — its own pass, do LAST)
**This is NOT polish — it's an information-architecture move. Isolate it. Do not bundle with 1–4.**

**Principle:** match surface to job. Protocol = READ (scoresheet). Design = AUTHORING. Element editing
belongs in Design, not in a scrolling context menu and not in read-only Protocol.

1. **Design becomes conditional:** builder when nothing selected (current behavior); **element editor**
   when an element is selected — a stable panel with the editable fields (Code/Label/Start/Duration,
   plus GOE/BV as appropriate) that does NOT vanish on outside interaction. Same pane, two states
   (build vs edit). Completes the Design pane's lifecycle (builder PLACES, editor MODIFIES).
2. **Context menu → pure ACTIONS:** remove the editable fields; keep Edit points, Clear path, path-info,
   Move to playhead, Add note, Copy, Paste, Duplicate, Delete. It now fits without scrolling.
3. **Protocol stays READ-ONLY** — no element editing added there.
4. **Selection drives it:** selecting via protocol row / rink marker / timeline clip all switch Design
   into edit mode for that element (reuse existing selection state).
- **Optional stopgap (only if Batch 5 is deferred):** a collapsed "Edit details" fold-out at the top of
  the context menu to stop the scroll now; retire it when the Design editor lands.
**Done when:** context menu no longer scrolls; Design edits a selected element in a stable panel;
Protocol unchanged; CI green.

---

## Sequencing summary
- **Now:** Batch 1 → 2 → 3 → 4 (the consistency sweep + bugs). Ship as the polish pass.
- **Then, separately:** Batch 5 (Design conditional editor) — its own focused commit.
- **Not in this doc:** the TIMELINE surface has NOT been audited yet (6 lanes, waveform, beat grid,
  chapters, transport). It's the next audit stage, before Rinkside. Do not improvise timeline changes here.

## Leave alone (working — do not "fix")
Consent UI, compliance panel (plain-language pass/fail), optimizer advisor structure, ice/cool palette,
the blade tracing, the ember accent (reserved for playhead / human moments). These are correct.
