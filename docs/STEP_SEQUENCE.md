# Step sequences (StSq / ChSq compile)

Coaches place **individual turns** on the Movement lane and rink. Protocol and compliance need a **derived** step sequence (level, BV, span) — not a hand-typed shell.

## Model

| Piece | Role |
|-------|------|
| Turn events (`kind=movement`, compileable turn codes) | Choreography truth — visible on rink |
| `step_sequence` container (`element.type=step_sequence`) | Protocol projection — timeline Elements lane |
| `stepSequenceRef` on turn | Links turn → container id |

**Compiled StSq** = container with ≥1 linked turn. **Deliberate StSq** = coach-placed shell with no linked turns (still visible on rink).

## Compile flow

1. **Shift+click** turns on the Movement lane (≥2).
2. **StSq (N)** chip or rink context menu → **Compile step sequence**.
3. `compileStepSequence()` creates or updates the container; sets `stepSequenceRef` on each turn.
4. Level/BV from `assessStSqFromEvents()` (`app/src/lib/engine/stepSequence.ts`, Python parity in `scripts/step_sequence.py`).

**Re-compile:** If all selected turns share one `stepSequenceRef`, that container is updated (merged with existing children — subset re-compile does not orphan siblings).

**Add to sequence:** Context menu on an existing compiled container — merges eligible **unlinked** turns only.

## Auto-sync

`applyStepSequenceSync()` runs on every `updateProgram`, undo/redo, and package load:

- Derives container `code`, `plannedBaseValue`, and time span from linked turns.
- Empty containers → `StSqB` placeholder.
- Cleans orphan `stepSequenceRef` when container is missing.

Derived code/BV are read-only in Protocol and rink menu when turns are linked.

## Rink visibility

`showEventOnRink()` hides **compiled** step sequences (linked turns remain). Deliberate shells (no linked turns) stay visible.

## Staging

New elements from Design bar **Stage** land in the **visible rink center** (pane-aware — docked canvas cell or floating layout minus overlapping panes), spiraling to the nearest free slot when occupied. Headless / zero-size viewports fall back to the legacy top-left band (`resolveStagingPosition`).

## Known limitations

| Issue | Status |
|-------|--------|
| Dragging StSq clip on Elements lane | Span overwritten by child turns on next sync — timeline position not independently editable |
| Optimizer | Treats `step_sequence` as opaque code; does not re-derive from linked turns | **Shipped (v1+v2)** — turn swaps with derived level/BV; see `docs/OPTIMIZER_UI_PLAN.md` v3 for multi-turn |
| Legacy annotations | Flat `atSec`/`text` read at display time; not migrated on load | **Dropped** — no legacy files in the wild |
| Mixed-sequence selection | Compiling turns from different sequences without explicit container still creates a new container |

## CI

- `uv run python scripts/step_sequence_test.py`
- `uv run python scripts/staging_position_test.py`
- Included in `uv run python scripts/ci_gate.py`
