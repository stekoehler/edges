# Settings surface — arrangement rules

*Codifies where configuration lives after WP-C–F and the 2026-07-24 Appearance pass. Read this before
adding any new coach-facing preference, document field, or Settings tab.*

**Related:** `docs/DESIGN_CONTROLS.md` (control tier grammar), `docs/EDGES_CONFIG_SURFACE_PLAN.md`
(work-package history), `docs/STUDIO_CHROME.md` (shell entry points), `docs/STUDIO_SHORTCUTS.md`
(keyboard catalog + backlog).

*Last updated: 2026-07-26 — Coach settings `.edges-settings` export/import on Data tab.*

---

## 1. What Settings is (and is not)

**Settings (⚙)** is the **coach-local customization overlay** — macOS System Settings shape: left nav,
right detail, near-full-screen dialog. It holds preferences that:

- Do **not** change program semantics when a recipient opens a `.edges` file (with documented exceptions), or
- Are **maintainer / catalogue** tools (bundled data review), or
- Are **defaults** applied only at placement time (durations, glyphs).

**Settings is not:**

- The program inspector (→ Context **Program** tab)
- The athlete record (→ Context **Athlete** tab)
- Live compliance verdict while building (→ Protocol **Compliance** section)
- Theme developer lab (→ Settings **Appearance** → Advanced only)

**Entry:** top bar **⚙** · **⌘,** toggles · **Escape** / **Done** closes. Registry:
`app/src/lib/studio/settingsShell.ts` → `SETTINGS_TABS`.

---

## 2. Placement decision tree

Before adding a control, answer in order:

```
1. Does it change program content, scoring, or compliance verdict for a recipient?
   YES → ProgramDocument field (or event field). UI on Context Program tab and/or builder.
         May also need Protocol readout. NOT coach-local-only.
   NO  → continue

2. Is it about the athlete identity, roster, consent, or path/glide defaults?
   YES → AthleteProfile + Context Athlete tab (AthletePathRosterPanel, AthleteLevelPanel, …).
         Consent NEVER returns to Settings.

3. Is it a default applied when placing new events (not retroactive)?
   YES → coachPrefs.v1 (durations, element duration overrides) → Settings Timeline.

4. Is it display-only (rink chrome, heatmap, markers, theme, glyphs)?
   YES → coachPrefs.v1 and/or studioConfig / theme prefs → Settings Personalization / Appearance / Glyphs / Accessibility.

5. Is it shell layout (panes, dock splits)?
   YES → layout prefs → Settings Layout. Quick toggle stays on top bar (duplicate allowed).

6. Is it bundled ISU requirements data or custom profile templates?
   YES → data pack + Settings Compliance (see docs/COMPLIANCE_PLAN.md).

7. Still unsure?
   STOP and write the ambiguity in the task report — do not invent a third home.
```

### Sorting rule (locked)

| Kind | Travels in `.edges`? | Typical storage | Typical UI |
|------|----------------------|-----------------|------------|
| Program foundation (`segment`) | Yes | `ProgramDocument` | Top bar Short \| Free |
| Competition context | Yes | `doc.competition` | Context → Program |
| Ruleset + custom profile | Yes | `doc.ruleset` | Context → Program (Requirements block) + Settings Compliance library |
| Design speed | Yes | `meta.designInputs` | Athlete banner + recapture |
| Element durations (placed) | Yes | `event.durationSec` | Timeline resize |
| Duration **defaults** | No | `coachPrefs.durations` | Settings → Timeline |
| Glide / success rate defaults | No* | `AthleteProfile` | Context → Athlete |
| Studio display toggles | No | `coachPrefs.studio` | Settings → Personalization |
| UI scale (density) | No | `coachPrefs.studio.uiScale` | Settings → Accessibility |
| Theme / glyphs | No | theme prefs + `coachPrefs.glyphs` | Settings → Appearance / Glyphs |
| Consent | No (provenance) | `AthleteProfile` | Context → Athlete |

\*Glide **on the document** is design-input capture (WP-A); athlete preset seeds new programs only.

---

## 3. Tab order and charter

Order is **product narrative**, not alphabetical. New tabs **append** unless a reorder is explicitly
approved — do not insert without updating this doc.

| # | Tab | `contentWidth` | Charter — what belongs here |
|---|-----|----------------|----------------------------|
| 1 | **Personalization** | `medium` | Rink + timeline **display** behaviour; heatmap + stretch floors (consent-gated). Section resets. |
| 2 | **Timeline & Music** | `narrow` | Default clip durations; per-code duration overrides; snap-to-beat. **Not** beat-map editing (Music overlay). |
| 3 | **Studio** | `narrow` | **Reset only** for studio prefs whose controls live under Personalization. No duplicate toggles. |
| 4 | **Layout** | `narrow` | Pane mode prose, dock splits, float layout reset. Top bar Fixed \| Floating stays duplicate. |
| 5 | **Appearance** | `wide` | Coach theme tier: Themes → Colors → Saved → Corners → Advanced (dev). Full pane width for chip/swatch wrap. |
| 6 | **Accessibility** | `narrow` | UI density (Default \| Large); future motion/contrast prefs. See `docs/ACCESSIBILITY.md`. |
| 7 | **Glyphs** | `narrow` | Rink marker registry overrides. Timeline text labels unchanged in v1. |
| 8 | **Data** | `medium` | **Coach settings backup** (`.edges-settings` export/import); athlete data source, profile import, demo load. Not program content. |
| 9 | **Compliance** | `wide` | Maintainer ISU catalogue + sign-off; coach **custom profile** library. Program tab: pick only. |

### Tabs that must not appear

| Rejected tab | Reason | Where it went |
|--------------|--------|----------------|
| Config | Conflated athlete + studio + theme | Split per tree above |
| Athlete | Identity is contextual to skater | Context → Athlete |
| Program | Document fields | Context → Program |
| Optimizer | Runtime advisor | Protocol pane |

---

## 4. Surfaces outside Settings (do not duplicate)

| Surface | Role | Compliance relevance |
|---------|------|----------------------|
| **Top bar** | Segment, pane mode, file menus | Segment only |
| **Context → Athlete** | Identity, level, roster, consent, path/roster | Level → category axis |
| **Context → Program** | Discipline, gender, season, ruleset mode, **overlay attach** | Primary program rules UI |
| **Protocol** | Score forecast, optimizer, ice coverage, **compliance verdict** | Read-only review while editing |
| **Music overlay** | Attach, beats, beat-map | — |
| **Pane Config → Advanced** | Legacy appearance stack (pane layout) | Mirror coach Appearance where needed |

---

## 5. Settings layout vocabulary

All Settings panels use **`settingsForm.css`** primitives. Match existing panels before inventing layout.

### 5.1 Panel shell

```text
Settings{Tab}Panel.svelte
└── .settings-form
    └── SettingsSection (title, optional description)
        ├── SettingsToggleRow / SettingsToggleStack     ← boolean prefs
        ├── SettingsFieldGrid (perRow 1–4)              ← label + control pairs
        ├── SettingsField + DecimalStepper / select       ← bounded numerics
        ├── settings-control-grid (2-col label-above)   ← Personalization heatmap block
        ├── contextForm.css (Context pane) / settingsForm.css (Settings overlay)
        ├── settings-inline-field                            ← sparse label | control rows
        └── .settings-placeholder                       ← pre-ship stub only
```

### 5.2 Section rules

- **One concern per `SettingsSection`** — if the title needs "and", split sections.
- **Description** — one sentence under title when the control effect is non-obvious (Timeline defaults, Layout).
- **`showDescription: false`** on tab when sections carry their own copy (Appearance, Personalization).
- **Section reset** — `settings-reset-btn` at section bottom; disabled when `*SectionAtDefaults()`. No global nuclear reset in v1.

### 5.3 Grid selection

| Pattern | Component | When |
|---------|-----------|------|
| Dense steppers, 2–4 per row | `SettingsFieldGrid` `perRow={2\|3\|4}` | Durations, corners, dev glass |
| Stacked single-pair rows | `SettingsFieldGrid` `perRow={1}` | Link toggles beside label rail |
| Label above control, 2 columns | `.settings-control-grid` | Personalization heatmap + floors |
| Mac-style toggle list | `SettingsToggleStack` | Related booleans (rink markers) |
| Flex-wrap chips | `ThemePresetChips` `singleRow?` | Theme/material preset rows |
| Flex-wrap swatches | `.swatch-flow` | Appearance color rows (4.25rem cells) |

**Width:** `field-grid` is `width: fit-content` — do not stretch steppers to pane width unless the tab
is `wide` and the section is intentionally full-bleed (Appearance chips/swatches only).

### 5.4 Content width tiers

| Tier | CSS | Tabs | Rule |
|------|-----|------|------|
| `narrow` | `max-width: 480px` | Timeline, Studio, Layout, Glyphs | Forms that should not balloon |
| `medium` | `max-width: 560px` | Personalization, Data | Mixed grids |
| `wide` | `min-width: min(100%, 36rem)` | Appearance, Compliance *(planned)* | Chip/swatch/catalogue rows |

Set `contentWidth` in `settingsShell.ts` when adding a tab.

### 5.5 Control tier in Settings

Settings uses **Context form tier** density (9–10px labels, `.ui-select`, `SettingsToggleRow`), not Design
dense 28px rows — except where `SettingsFieldGrid` pairs with `DecimalStepper` (Timeline, Glyphs global bar).

Do **not** use floating pane chrome styles inside Settings.

---

## 6. Duplication policy

| Control | Quick access | Full settings |
|---------|--------------|---------------|
| Fixed \| Floating | Top bar `PaneLayoutSegmentControl` | Settings → Layout (prose + dock reset) |
| Short \| Free | Top bar | Context → Program (segment row) |
| Beat grid / snap | Timeline header | Settings → Timeline (snap only) |
| Theme chips | — | Settings → Appearance only |
| Compliance overlay attach | — | Context → Program (attachment); library in Settings → Compliance |

**Rule:** quick access may exist only when the full Settings tab explains side effects. Never three homes.

---

## 7. Adding a new Settings tab (checklist)

1. Add `SettingsTabId` + `SETTINGS_TABS` entry (`contentWidth`, `showDescription`).
2. Create `Settings{Tab}Panel.svelte` using section primitives only.
3. Wire route in `SettingsShell.svelte`.
4. If coach-local: extend `coachPrefs.v1` + `resetPreferencesSection()` + migration in `loadCoachPrefsDocument`.
5. If document field: **do not** add a tab — use Program tab + types + forward-compatible schema.
6. Update this file §3 table and `docs/STUDIO_CHROME.md` § Settings.
7. `progress.md` entry with placement rationale.

---

## 8. Known drift (fix when touching area)

| Item | Issue | Target |
|------|-------|--------|
| `STUDIO_CHROME.md` Context tabs | Still mentions **Config** tab | Athlete + Program only |
| `DESIGN_CONTROLS.md` §6 | "Config → Appearance" for corners | Settings → Appearance |
| Pane `ThemeAppearanceSection` `layout='pane'` | Older collapsible Advanced | Align with Settings coach tier when pane Config retired |
| Settings → Studio | Reset-only stub | Keep until Personalization owns all controls |

---

## 9. File map

| Path | Role |
|------|------|
| `studio/settingsShell.ts` | Tab registry, open state |
| `studio/SettingsShell.svelte` | Overlay chrome |
| `components/settings/Settings*Panel.svelte` | Tab bodies |
| `components/settings/SettingsSection.svelte` | Section wrapper |
| `components/settings/settingsForm.css` | Shared form layout |
| `components/settings/fieldGrid.css` | Field grid rails |
| `preferences/coachPrefs.ts` | Coach-local bucket |
| `preferences/coachLocalSections.ts` | Settings export collect/apply adapters |
| `preferences/coachSettings.ts` | `.edges-settings` bundle wire format |
| `preferences/reset.ts` | Per-section reset registry |

---

## 10. Coach settings backup (Data tab)

**Export** writes a versioned `.edges-settings` JSON file (theme, layout, coach prefs including overlay
templates, saved appearances, athlete profile). **Import** is replace-all with confirm — programs and
identity keys (`install.id`, attestor) are never touched.

### Manual Chromium checklist

1. Customize theme, layout, a shortcut, a compliance template, and athlete data.
2. Settings → Data → **Export settings…** — save `.edges-settings`.
3. DevTools → Application → clear coach-local keys or site data.
4. Reload — defaults visible.
5. Settings → Data → **Import settings…** → confirm **Replace settings**.
6. Verify theme, layout, templates, and athlete restored; open a program — content unchanged.
