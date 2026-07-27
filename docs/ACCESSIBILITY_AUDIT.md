# Accessibility audit — Studio v1

*Audit date: 2026-07-26 · Bar: WCAG 2.2 Level AA · Report only — no remediation in this pass*

**North star:** `[ACCESSIBILITY.md](ACCESSIBILITY.md)`  
**Related:** `[STUDIO_SHORTCUTS.md](STUDIO_SHORTCUTS.md)`, `[UI_SCALE.md](UI_SCALE.md)`, `[COLOR_TOKENS.md](COLOR_TOKENS.md)`

---

## 1. Executive summary

**Overall posture:** Settings overlay and consent dialogs are structurally sound (dialog semantics, focus trap, nav landmarks). The core coach workflow — rink placement, timeline editing, File/Edit menus — remains **pointer-first**. There is **no global** `:focus-visible` **system**; focus rings exist on four controls only. Theme anchor contrast is **CI-gated**; UI behaviour and keyboard coverage are **not**.


| Metric         | Count |
| -------------- | ----- |
| Findings total | 30    |
| Critical       | 3     |
| High           | 11    |
| Medium         | 13    |
| Low            | 3     |


**Theme contrast (CI):** `theme-derivation-test.ts` — **PASS** (all `THEME_PRESETS` light + dark bundles). Scope is theme tokens only — not Large UI scale, lane colors, or focus-ring visibility.

**Recommended remediation order:** A11y-A (foundation) → A11y-C (Settings/forms) → A11y-B (keyboard) → A11y-D (canvas parallels) → A11y-E (deferred: Playwright/axe; theme-only contrast stays in dedicated theme CI per maintainer decision).

---



## 2. Coach workflow scorecard


| Journey step                     | Keyboard-only                                      | AT / screen reader           | Score       | Blocking findings  |
| -------------------------------- | -------------------------------------------------- | ---------------------------- | ----------- | ------------------ |
| Open app / Welcome → new program | Partial (no skip to workspace)                     | Partial                      | **Partial** | A11Y-004, A11Y-005 |
| Open .edges / save consent       | Yes (trapped dialog)                               | Yes                          | **Pass**    | —                  |
| Place element on rink            | **No**                                             | Partial (Protocol list only) | **Fail**    | A11Y-023           |
| Edit element (Design / PCS)      | Partial (shortcuts; dense controls)                | Partial                      | **Partial** | A11Y-001, A11Y-003 |
| Timeline move / resize clip      | **No** (drag only; Enter opens menu on some clips) | Fail                         | **Fail**    | A11Y-009           |
| File → Share / Export            | Partial (menu opens; no arrow nav)                 | Partial                      | **Partial** | A11Y-010, A11Y-011 |
| Settings → change pref           | Yes (⌘,, trap, toggles labeled)                    | Partial (SettingsRow gaps)   | **Partial** | A11Y-015, A11Y-016 |
| Floating panes + rail            | Partial                                            | Partial                      | **Partial** | A11Y-030           |


**Exit criterion for full AA (keyboard-only open → place → PCS → export):** **Not met.**

---



## 3. WCAG 2.2 AA matrix

Status key: **Met** · **Partial** · **Not met** · **N/A (exception)**


| Criterion  | Name                        | Status  | Finding(s)                                                  |
| ---------- | --------------------------- | ------- | ----------------------------------------------------------- |
| **1.1.1**  | Non-text Content            | Partial | A11Y-026 (waveform); rink mitigated via Protocol — A11Y-024 |
| **1.3.1**  | Info and Relationships      | Partial | A11Y-004, A11Y-015, A11Y-022                                |
| **1.4.3**  | Contrast (Minimum)          | Partial | Theme CI pass; A11Y-007, A11Y-008                           |
| **1.4.11** | Non-text Contrast           | Partial | A11Y-002 (focus ring); lane/UI chrome untested              |
| **2.1.1**  | Keyboard                    | Not met | A11Y-009, A11Y-011, A11Y-023, A11Y-030                      |
| **2.1.2**  | No Keyboard Trap            | Partial | Traps on 4 overlays; A11Y-017, A11Y-018, A11Y-019           |
| **2.3.3**  | Animation from Interactions | Partial | A11Y-006                                                    |
| **2.4.1**  | Bypass Blocks               | Not met | A11Y-004                                                    |
| **2.4.3**  | Focus Order                 | Partial | A11Y-020, overlays without trap                             |
| **2.4.7**  | Focus Visible               | Not met | A11Y-001, A11Y-003                                          |
| **2.4.11** | Focus Appearance (AA)       | Not met | A11Y-002                                                    |
| **3.2.4**  | Consistent Identification   | Partial | Menu patterns inconsistent — A11Y-010                       |
| **3.3.2**  | Labels or Instructions      | Partial | A11Y-015, A11Y-016; SettingsToggleRow OK                    |
| **4.1.2**  | Name, Role, Value           | Partial | A11Y-010, timeline clips — A11Y-009                         |
| **4.1.3**  | Status Messages             | Not met | A11Y-005, A11Y-025                                          |


---



## 4. Findings register


| ID       | Sev      | Phase | WCAG          | Surface           | Summary                                                                                              | Evidence                                                                                        | Remediation hint                                                                            |
| -------- | -------- | ----- | ------------- | ----------------- | ---------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| A11Y-001 | Critical | A     | 2.4.7, 2.4.11 | Global            | No global `:focus-visible` ring for buttons, menus, segments, transport                              | Only `.pane-collapse-btn:focus-visible` in `app.css`; `MaterialSymbol` styles parent hover only | Add `--focus-ring` token + global `:focus-visible` in `app.css`; tier exceptions documented |
| A11Y-002 | High     | A     | 2.4.11        | Theme             | `--focus-accent-ring` is 1px @ 20% opacity — likely insufficient for focus appearance                | `buildTheme.ts` → `rgba(accent, 0.2)`; used in 4 components                                     | Strengthen ring (2px, higher contrast); use on `:focus-visible` only                        |
| A11Y-003 | High     | A     | 2.4.7         | Design / Context  | `outline: none` without `:focus-visible` substitute                                                  | `DecimalStepper`, `TimelineZoomControls`, `RosterMatrixCell`, `ProgramNotesField`               | Replace `:focus`+`outline:none` with `:focus-visible` + ring                                |
| A11Y-004 | High     | A     | 2.4.1         | App shell         | No skip link; no `<main>` landmark                                                                   | `App.svelte` root `<div class="app">`; `StudioTopBar` is `<header>` only                        | Skip link → `#studio-main`; wrap workspace in `<main>`                                      |
| A11Y-005 | High     | A     | 4.1.3         | App chrome        | Save/durability/export status not in `aria-live` region                                              | `App.svelte` / top bar use plain `<span>` for hints                                             | `role="status"` `aria-live="polite"` region for durability + placement hints                |
| A11Y-006 | Medium   | A     | 2.3.3         | Motion            | `prefers-reduced-motion` only on pane body transitions                                               | `FloatingPane.svelte`, `DockStudioShell.svelte` only                                            | Extend to pane collapse, transport, path HUD, map playback reveal                           |
| A11Y-007 | Medium   | A     | 1.4.3         | UI scale          | Large preset not covered by theme contrast CI                                                        | `theme-derivation-test.ts` tests anchor tokens at scale 1                                       | Document pairs at Large; optional spot-check script (not default CI)                        |
| A11Y-008 | Medium   | A     | 1.4.3         | Timeline          | Lane label colors not in contrast CI                                                                 | `--track-*` derived colors; ad-hoc `palette-derived-ice-scan.ts` not gated                      | Extend theme test or document lane pairs in `COLOR_TOKENS.md`                               |
| A11Y-009 | Critical | B     | 2.1.1         | Timeline          | No roving tabindex / arrow navigation between clips                                                  | `TrackTimeline.svelte` — pointer drag; Enter on some clips only                                 | Roving `tabindex` per lane; arrow keys; Space to activate                                   |
| A11Y-010 | High     | B     | 4.1.2         | File / Edit menus | `role="menu"` panel but items are `.menu-item` buttons without `role="menuitem"`                     | `MenuButton.svelte`, `ProgramMenu.svelte`                                                       | WAI-ARIA menu pattern on all menu buttons                                                   |
| A11Y-011 | High     | B     | 2.1.1         | File / Edit menus | Menu opens without moving focus; no arrow keys                                                       | `MenuButton.svelte` — Escape closes only                                                        | Focus first item on open; ↑↓ navigate; typeahead optional                                   |
| A11Y-012 | Medium   | B     | 2.1.1         | Rink menu         | Rink context menu does not handle Escape (stopPropagation only)                                      | `RinkContextMenu.svelte` `onkeydown`                                                            | Close on Escape; return focus to trigger                                                    |
| A11Y-013 | Medium   | B     | 2.1.1         | Context menus     | Chapter/Annotation/Rink have `menuitem` but no arrow-key roving focus                                | Context menu components                                                                         | Shared menu keyboard module                                                                 |
| A11Y-014 | Medium   | B     | 2.1.1         | Global            | Shortcut catalog incomplete vs interactive surfaces                                                  | `STUDIO_SHORTCUTS.md` backlog                                                                   | Audit handlers; document shipped vs gaps                                                    |
| A11Y-015 | High     | C     | 3.3.2         | Settings          | `SettingsRow` uses `<span>` label — not associated with control                                      | `SettingsRow.svelte` — zero `<label for>` in codebase                                           | `id` on control + `<label for>` or `aria-labelledby`                                        |
| A11Y-016 | High     | C     | 3.3.2         | Settings          | ~~Data source~~ `<select>` ~~lacks accessible name~~ **Shipped 2026-07-26** — `aria-label` on select | `SettingsDataPanel.svelte`                                                                      | SettingsRow `<label for>` still open (A11Y-015)                                             |
| A11Y-017 | High     | C     | 2.1.2         | Version history   | Dialog without `aria-modal` or focus trap                                                            | `VersionHistoryPanel.svelte` — `role="dialog"` only                                             | `use:focusTrap` + `aria-modal="true"`                                                       |
| A11Y-018 | High     | C     | 2.1.2         | Music beat        | Beat map overlay dialog without trap / `aria-modal`                                                  | `MusicBeatPanel.svelte`                                                                         | Same as A11Y-017                                                                            |
| A11Y-019 | Medium   | C     | 2.1.2         | Chapter / Note    | Create dialogs: Escape only, no focus trap                                                           | `ChapterCreateDialog.svelte`, `NoteCreateDialog.svelte`                                         | Trap + initial focus                                                                        |
| A11Y-020 | Medium   | C     | 2.4.3         | Overlays          | No focus restore to trigger on dialog/menu close                                                     | All overlays                                                                                    | Store `document.activeElement` on open; restore on close                                    |
| A11Y-021 | Low      | C     | 3.3.2         | Settings          | **Positive:** `SettingsToggleRow` wraps switch in `<label>`                                          | `SettingsToggleRow.svelte`                                                                      | Reuse pattern for SettingsRow                                                               |
| A11Y-022 | Medium   | C     | 1.3.1         | Compliance        | Jump grid corner cell only `aria-hidden`; header `scope` unclear                                     | `JumpComplianceGrid.svelte`                                                                     | `scope="col"` / `scope="row"` on headers                                                    |
| A11Y-023 | Critical | D     | 2.1.1         | Rink              | No keyboard selection or placement on ice                                                            | `ProgramMap.svelte` — `svelte-ignore` click/key events                                          | Protocol-synced selection; keyboard list parallel (exception mitigation)                    |
| A11Y-024 | Medium   | D     | 2.1.1         | Protocol          | Table rows: Enter selects; no arrows; `role="button"` on `<tr>`                                      | `ProtocolPanel.svelte`                                                                          | Roving rows; announce selection; prefer native button in cell                               |
| A11Y-025 | Medium   | D     | 4.1.3         | Path draw         | Path draw HUD has no live region for mode/state                                                      | `PathDrawHud.svelte`                                                                            | `aria-live` for armed/saved/cancelled                                                       |
| A11Y-026 | Medium   | D     | 1.1.1         | Waveform          | Canvas waveform — no DOM text alternative for beat grid                                              | `MusicWaveformLane.svelte`                                                                      | Documented exception; beat grid decorative if music lane labeled                            |
| A11Y-027 | Low      | E     | —             | CI                | No Playwright / axe-core smoke tests                                                                 | `package.json`                                                                                  | Deferred until A–D ship (maintainer decision)                                               |
| A11Y-028 | Low      | E     | —             | CI                | Svelte a11y warnings not in `ci_gate.py`                                                             | `svelte.config.js`                                                                              | Ratchet warn → fail after suppressions reduced                                              |
| A11Y-029 | Medium   | A/E   | —             | Lint debt         | 28 `svelte-ignore a11y` suppressions across 15 files                                                 | See appendix B                                                                                  | Reduce per file; document remaining exceptions                                              |
| A11Y-030 | Medium   | B     | 2.1.1         | Layout            | Dock splitters / pane resize pointer-only                                                            | `DockSplitter.svelte`, `FloatingPane.svelte`                                                    | Keyboard resize alternative or document deferral                                            |


---



## 5. Surface inventory (manual review)


| Surface                   | Pass | Partial | Fail | Exception | Notes                                      |
| ------------------------- | ---- | ------- | ---- | --------- | ------------------------------------------ |
| App chrome                |      | ✓       |      |           | Header yes; main/skip/live region missing  |
| File / Edit menus         |      |         | ✓    |           | Native buttons; weak menu ARIA             |
| Settings (9 tabs)         |      | ✓       |      |           | Shell excellent; row labels weak           |
| Context / Athlete         |      | ✓       |      |           | `context-field` visual labels; no `for=`   |
| Design dense              |      | ✓       |      |           | Segment groups labeled; focus inconsistent |
| Timeline                  |      |         | ✓    |           | Pointer-primary; partial Enter handlers    |
| Protocol                  |      | ✓       |      |           | Best AT path for program structure         |
| Rink / canvas             |      |         |      | ✓         | Exception; Protocol mitigation partial     |
| Consent / confirm dialogs | ✓    |         |      |           | Trap + `aria-modal`                        |
| Version / Music overlays  |      |         | ✓    |           | Dialog role without trap                   |
| Context menus             |      | ✓       |      |           | Rink/Chapter/Annotation differ on Escape   |
| Floating panes + rail     |      | ✓       |      |           | Region labels; minimize keyboard partial   |
| Accessibility tab         | ✓    |         |      |           | UI scale segment; motion deferred          |


---



## 6. Theme contrast appendix

**Source:** `npx vite-node scripts/theme-derivation-test.ts` (2026-07-26) — **PASS**

**Per-preset checks (each light + dark where** `darkAnchors` **exists):**


| Check                       | Threshold                                                |
| --------------------------- | -------------------------------------------------------- |
| `--ink` on `--ice`          | ≥ 4.5:1                                                  |
| `--ink` on `--palette-100`  | ≥ 4.5:1                                                  |
| `--edge` on `--ice`         | ≥ 3.0:1                                                  |
| `--jump` on `--ice-surface` | ≥ 3.0:1 (dark only)                                      |
| Anchor separation           | `elements`, `path`, `annotations` vs `surface` heuristic |


**Also tested:** OKLCH roundtrip, palette proposal templates, Catppuccin / Tangerine edge cases, dark `laneNotes` derivation.

**Out of theme-CI scope (gaps):**

- Large UI scale (`--ui-scale: 1.35`) — same token pairs, larger computed px; ratios unchanged but **focus ring physical size** and **touch targets** need separate audit (A11Y-007).
- `--focus-accent-ring`, status colors on semantic buttons, timeline lane stripes.
- Coach-custom anchor edits in Appearance (runtime only).

---



## 7. Known exceptions — mitigation status


| Surface                       | WCAG claim                          | Mitigation today                                               | Mitigation score                 |
| ----------------------------- | ----------------------------------- | -------------------------------------------------------------- | -------------------------------- |
| Rink SVG (`ProgramMap`)       | Cannot meet full keyboard on canvas | `role="img"` + `aria-label`; Protocol table lists elements     | **Partial** — A11Y-023, A11Y-024 |
| Waveform canvas               | No text for waveform shape          | Placeholder text when empty/decoding; lane labeled in timeline | **Partial** — A11Y-026           |
| Beat grid overlay             | Visual only                         | Toggle in Settings; no AT description of grid                  | **Low**                          |
| Dense Design at Default scale | Small touch targets                 | Large UI scale preset                                          | **Partial** — A11Y-007           |


---



## 8. Appendix A — Automated inventory (2026-07-26)


| Scan                             | Result                                                                |
| -------------------------------- | --------------------------------------------------------------------- |
| `:focus-visible` rules           | **3** locations (`app.css` pane-collapse; `MaterialSymbol.svelte` ×2) |
| `outline: none`                  | **4** files (see A11Y-003)                                            |
| `:focus` + `--focus-accent-ring` | **4** components                                                      |
| `aria-label` usages              | **~90** across `app/src` (grep count)                                 |
| `<label for=`                    | **0** in `app/src`                                                    |
| `aria-modal="true"`              | **4** files (Settings, Confirm, Recovery, FileSaveConsent)            |
| `focusTrap` / `focusTrapAction`  | **4** consumers (same four)                                           |
| `role="dialog"`                  | **7** surfaces; **4** trapped                                         |
| `role="menu"`                    | MenuButton, Rink/Chapter/Annotation context menus                     |
| `role="menuitem"`                | Chapter, Annotation, Rink menus (**not** File/Edit)                   |
| `prefers-reduced-motion`         | **2** files                                                           |
| `svelte-ignore a11y`             | **28** suppressions, **15** files                                     |
| `<main>` / skip link             | **None** in App                                                       |


---



## 9. Appendix B — `svelte-ignore a11y` inventory


| File                           | Suppressions | Rules suppressed                       |
| ------------------------------ | ------------ | -------------------------------------- |
| `TrackTimeline.svelte`         | 7            | `no_static_element_interactions`       |
| `FloatingPane.svelte`          | 4            | static interactions, click/key         |
| `ProgramMap.svelte`            | 2            | click/key, noninteractive interactions |
| `VersionHistoryPanel.svelte`   | 2            | click/key, static interactions         |
| `SettingsShell.svelte`         | 1            | backdrop click/key                     |
| `MusicBeatPanel.svelte`        | 1            | backdrop click/key                     |
| `InfiniteCanvas.svelte`        | 1            | static interactions                    |
| `DockSplitter.svelte`          | 1            | static interactions                    |
| `RinkContextMenu.svelte`       | 1            | static interactions                    |
| `ChapterContextMenu.svelte`    | 1            | static interactions                    |
| `AnnotationContextMenu.svelte` | 1            | static interactions                    |
| `RosterSuccessRateMenu.svelte` | 1            | static interactions                    |
| `PathDrawHud.svelte`           | 1            | static interactions                    |
| `ExpressionBuilder.svelte`     | 1            | static interactions                    |
| `ElementBuilder.svelte`        | 1            | static interactions                    |


---



## 10. Remediation backlog (post-audit — awaiting approval)



### A11y-A — Foundation

- [x] A11Y-001 Global `:focus-visible` system (2026-07-27)
- [x] A11Y-002 Keyboard `--focus-ring-strong` / `--focus-ring-color` tokens (2026-07-27)
- [x] A11Y-003 Four `outline: none` controls — additive keyboard rings (2026-07-27)
- [x] A11Y-004 Skip link + `<main>` landmark (2026-07-27)
- [x] A11Y-005 `aria-live` status region (2026-07-27)
- [x] A11Y-006 `prefers-reduced-motion` sweep (2026-07-27)
- [x] A11Y-007 Document Large-scale contrast note in `COLOR_TOKENS.md` (2026-07-27)
- [x] A11Y-008 Lane color contrast documentation (2026-07-27)



### A11y-C — Settings + forms

- [ ] A11Y-015 SettingsRow label association
- [x] A11Y-016 Settings Data panel select label (2026-07-26)
- [ ] A11Y-017 Version history trap + `aria-modal`
- [ ] A11Y-018 Music beat panel trap + `aria-modal`
- [ ] A11Y-019 Chapter/Note dialog traps
- [ ] A11Y-020 Focus restore on close
- [ ] A11Y-022 Compliance grid header scope



### A11y-B — Keyboard

- [ ] A11Y-009 Timeline roving tabindex + arrows
- [ ] A11Y-010 File/Edit `menuitem` roles
- [ ] A11Y-011 File/Edit menu keyboard pattern
- [ ] A11Y-012 Rink menu Escape
- [ ] A11Y-013 Context menu arrow navigation
- [ ] A11Y-014 Shortcut catalog completion
- [ ] A11Y-030 Pane resize keyboard policy



### A11y-D — Canvas parallel paths

- [ ] A11Y-023 Protocol-synced rink selection (keyboard)
- [ ] A11Y-024 Protocol table arrow navigation
- [ ] A11Y-025 Path draw HUD live region
- [ ] A11Y-026 Waveform exception doc (finalize)



### A11y-E — CI (deferred)

- [ ] A11Y-027 Playwright + axe smoke (after A–D)
- [ ] A11Y-028 Svelte a11y lint in CI (ratchet)
- [ ] A11Y-029 Reduce `svelte-ignore` count with target cap

---



## 11. Deferred (out of audit remediation scope)

- Playwright / axe-core E2E — until A11y-A–D complete
- App-wide contrast gate in default `ci_gate.py` — theme-dedicated CI only
- `prefers-contrast` / motion prefs in Settings Accessibility tab
- Rinkside surface (not designed)
- WCAG certification / third-party VPAT

---



## 12. Positive findings (preserve)

1. **SettingsShell** — `role="dialog"`, `aria-modal`, `focusTrap`, `<nav>` + `<section aria-labelledby>`.
2. **Consent stack** — `FileSaveConsentDialog`, `RecoveryPrompt`, `ConfirmDialog` — trapped modals with labelled headings.
3. **SettingsToggleRow** — native `<label>` wrapping switch input.
4. **Context menus (rink/chapter/annotation)** — `role="menu"` + `role="menuitem"` on actions.
5. **Theme pipeline** — automated contrast on all shipping presets (`theme-derivation-test.ts`).
6. **Keyboard shortcuts** — global layer in `App.svelte` + documented catalog; consent and Settings respect Escape.
7. **UI scale** — Accessibility tab ships density preset (separate from this behavioural audit).

---

*End of audit. Review findings; approve phased remediation before implementation.*

---



## 13. v1 shipping posture

**Decision (2026-07-26):** Full a11y remediation is **not a v1 ship blocker**. Studio v1 ships with:

- This audit on record (honest gap analysis, no WCAG certification claim)
- **UI scale** preset (Settings → Accessibility) as the coach-facing readability lever
- **Theme contrast CI** unchanged (anchor tokens on all presets)
- Documented **canvas exceptions** (rink, waveform) with Protocol as partial AT path

**What v1 does not claim:** WCAG 2.2 AA compliance, keyboard-only coach workflow, or screen-reader-complete rink editing.

**v1 guardrail going forward:** New UI work should not add `svelte-ignore a11y` or hard regressions; full remediation waits for a post-v1 program.

---



## 14. Remediation stages — effort and implications

Rough sizing for planning (not commitments). Each stage = implement → bug pass → targeted checks; no Playwright until A11y-E.


| Stage      | Scope                                                                                                               | Findings                    | Effort (agent sessions) | Product implication                                                                                                                   |
| ---------- | ------------------------------------------------------------------------------------------------------------------- | --------------------------- | ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| **A11y-A** | Global focus-visible, stronger focus token, skip link + `<main>`, `aria-live` status, reduced motion, contrast docs | A11Y-001–008, 029 (partial) | **1–2**                 | Visible focus rings everywhere; status announced to AT; motion respects OS pref. Low coach-facing behaviour change.                   |
| **A11y-C** | Settings label wiring, Version History + Music Beat traps, focus restore, compliance grid headers                   | A11Y-015–020, 022           | **1**                   | Settings and overlays feel “proper” to AT users. Contained surface area.                                                              |
| **A11y-B** | Timeline keyboard model, File/Edit menu pattern, context menu arrows/Escape, shortcut catalog                       | A11Y-009–014, 030           | **2–3**                 | **Largest UX design work** — timeline roving focus affects power users; menus need arrow-key spec. Does not fix rink placement alone. |
| **A11y-D** | Protocol ↔ selection sync, path draw announcements, waveform exception finalization                                 | A11Y-023–026                | **1–2**                 | Rink remains canvas exception; keyboard path is **list/protocol-first**, not pixel-on-ice. May need product copy in Protocol.         |
| **A11y-E** | Playwright + axe smoke, svelte a11y CI ratchet, suppressions cap                                                    | A11Y-027–029                | **1** (+ ongoing)       | **Deferred** until A–D land; theme contrast stays theme-dedicated CI only.                                                            |


**Total post-v1 program:** ~**6–9 focused sessions** for A–D; E when ready to gate PRs.

**Critical path:** A11y-A (foundation) → C (Settings) can parallel prep for B. **B + D together** are required before “keyboard-only open → place → PCS → export” is credible — B alone does not unblock rink (A11Y-023).

**Risk if deferred indefinitely:** Pointer-first Studio is acceptable for v1 coach demographic but limits federation/club procurement stories that ask for accessibility statements. UI scale mitigates readability; it does not fix keyboard or AT gaps.

**Recommended post-v1 sequence:** A → C → (B ∥ D prep) → B → D → E.