# Choreographic sequences (ChSq compile)

Coaches place **individual choreo moves** (`kind=choreo` from the expressions catalogue) on the Movement lane. Protocol and compliance need a **derived** ChSq container — fixed `ChSq1`, GOE-only scoring.

## Model

| Piece | Role |
|-------|------|
| Choreo move events (`kind=choreo`, catalogue `expressionId`) | Choreography truth — visible on rink |
| `choreo_sequence` container (`element.type=choreo_sequence`) | Protocol projection — Elements lane |
| `choreoSequenceRef` on move | Links move → container id |

**Compiled ChSq** = container with ≥1 linked move. **Deliberate ChSq** = coach-placed shell with no linked moves.

Unlike StSq, **level is not derived** — SOV has only `ChSq1` (fixed BV). Compile derives **timeline span** and **distinct-movement** compliance hints.

## Compile flow

1. Place ≥2 choreo moves from Design → Expression → **Moves** (fan kick, lunge, …).
2. **Shift+click** moves on the Movement lane.
3. **ChSq (N)** chip or rink context menu → **Compile to choreo sequence**.
4. `compileChoreoSequence()` creates/updates container; sets `choreoSequenceRef` on each move.

**Re-compile:** Shared `choreoSequenceRef` on selection updates that container (merged with existing children).

## Auto-sync

`applyChoreoSequenceSync()` runs on every `updateProgram`, undo/redo, and package load (chained with StSq sync):

- Container stays `ChSq1` with catalogue BV.
- Span from first → last linked move.
- Orphan `choreoSequenceRef` cleaned when container missing.

## ISU rule (assist only)

ChSq requires **≥2 different** choreographic movements. Compile warns when moves duplicate the same `expressionId` (or label fallback). Turns used as connectors do not count — only `kind=choreo` children.

## Rink visibility

Compiled `choreo_sequence` shells are hidden on the rink (linked moves remain), same as compiled StSq.

## CI

- `uv run python scripts/choreo_sequence_test.py`
- `npx vite-node scripts/choreo-sequence-test.ts` (in `app/`)
- Included in `uv run python scripts/ci_gate.py`

## Relation to StSq

| | StSq | ChSq |
|---|------|------|
| Children | Turns (`kind=step`) | Choreo moves (`kind=choreo`) |
| Container type | `step_sequence` | `choreo_sequence` |
| Code | `StSqB`…`StSq4` | Always `ChSq1` |
| Ref field | `stepSequenceRef` | `choreoSequenceRef` |

Legacy: compiling **turns** with `ChSq` prefix into `step_sequence` remains but is incorrect for ISU ChSq — use the choreo-move compile path instead.
