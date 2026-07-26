# Studio keyboard shortcuts

*Authoritative catalog: `app/src/lib/studio/keyboardShortcuts.ts` · Settings UI: **Settings → Studio**.*

*Last updated: 2026-07-26.*

Shortcuts are ignored while typing in a field (`input`, `textarea`, `select`, or contenteditable). Hold
bindings and single-key bindings do not fire during shortcut rebinding in Settings.

---

## Shipped

| Action | Keys | Notes |
|--------|------|-------|
| Open Settings | ⌘, (Ctrl+,) | Toggles overlay |
| New program | ⌘N | |
| Toggle Fixed / Floating panes | ⌘⇧F (Ctrl⇧F) | Same as top-bar segment control |
| Play / pause music | **Space** | Key**up** toggles transport; **Space+drag** pans the rink (no play toggle) |
| Nudge playhead ±1 beat | **,** / **.** | Uses program `beatMap`; without a map, 0.5s steps (120 BPM) |
| Draw / cancel path | **P** | Selected element only; same as Design **Draw path** |
| Ripple edit (hold) | **R** (editable) | Hold while dragging timeline clips; see Personalization for always-on |
| Undo | ⌘Z | |
| Redo | ⌘⇧Z / ⌘Y | |
| Copy element | ⌘C | Selection required |
| Paste element | ⌘V | |
| Duplicate element | ⌘D | Selection required |
| Delete element | Delete / Backspace | Selection required |
| Deselect / cancel | Escape | Also cancels path draw, placement, Settings |

**Rink pan:** hold **Space** and drag on the canvas background (middle-mouse also pans).

---

## Backlog (not implemented)

Prioritized ideas — add to `FIXED_SHORTCUT_CATALOG` + `App.svelte` when shipped.

| Priority | Action | Proposed keys | Rationale |
|----------|--------|---------------|-----------|
| High | Snap to beat (hold) | **B** hold | Pairs with ripple hold; momentary placement quantize |
| High | Beat grid toggle | **G** | Quick waveform reference without opening Settings |
| Medium | Focus pane (floating) | **1–4** | Jump to Timeline / Rink / Design / Protocol |
| Medium | Move selection to playhead | **T** or ⌘⇧T | Faster than context menu |
| Low | Command palette | ⌘K | When shortcut count exceeds cheat-sheet usefulness |
| Low | Editable chords | — | Rebinding ⌘C etc. needs conflict resolution; only ripple hold is editable today |

**Defer:** whole-program generation shortcuts, compliance shortcuts (live in Protocol surface).

---

## Implementation notes

- **Space vs pan:** `spacePanEngaged` in `keyboardShortcuts.ts` is set when a Space-initiated pan starts in
  `InfiniteCanvas.svelte`; play/pause runs on Space keyup only when pan did not engage.
- **Playhead nudge:** `nudgeSecByBeats()` in `beatMap.ts` — whole-beat steps via `beatAtSec` /
  `secAtBeat`.
- **Tests:** `keyboard-shortcuts-test.ts`, `beat-map-tier1-test.ts` (nudge math).
