# Studio playback — transport, rink skater, map reveal

*How audio transport links the timeline and rink during Play.*

## Overview

Pressing **Play** advances `currentTime` from the hidden `<audio>` element (`App.svelte`). The timeline playhead and rink skater both subscribe to that clock. Pause clears playback-only visuals on the map.

```mermaid
flowchart LR
  Audio["audio.currentTime"] --> CT[currentTime store]
  CT --> Timeline[TrackTimeline playhead]
  CT --> Rink[RinkStage / ProgramMap]
  IP[isPlaying] --> Rink
```

## Modules

| Module | Role |
|--------|------|
| `app/src/lib/music/` | Attach audio, beat map, waveform peaks, hybrid pack I/O |
| `app/src/lib/studio/timelineView.ts` | Timeline zoom/pan stores; playhead-anchored wheel zoom |
| `app/src/lib/studio/smoothPlayhead.ts` | rAF extrapolation between sparse `timeupdate` ticks |
| `app/src/lib/studio/skaterTrajectory.ts` | Skater position at `t`; map reveal progress |
| `app/src/lib/studio/pathTimeline.ts` | Path glide clips on the Movement lane (physics duration) |

## Rink skater

While `isPlaying`:

- **Teal dot** on `ProgramMap` at `skaterPositionAtSec(events, t, glideSpeedMps)`.
- Position is built from ordered events: **hold** at element anchors during each event window; **glide** along drawn `pathCurve` legs (or straight lerp) across the **full gap** from prior element end → next element start.
- **Smooth motion:** `smoothPlayhead.ts` extrapolates real-time between audio `timeupdate` updates so the dot does not stutter.

## Map reveal (playback-only)

During play, unskated content on the rink map is dimmed (`PLAYBACK_DIM_OPACITY ≈ 0.3`):

| Layer | Reveal rule |
|-------|-------------|
| **Element markers** | Full opacity once playhead ≥ element end (`startSec + durationSec`) |
| **Element chapter rings** | Structural (not playback): progress-ladder ring when 2+ chapters and pref on — see `CHAPTERS.md` |
| **Paths** | Progressive `stroke-dashoffset` along arc length; fraction uses the **same inter-element gap** as skater glide (not the shorter physics clip on the Movement lane) |
| **Annotation pins** | Full opacity once playhead ≥ `anchor.atSec` |

Path reveal uses a dim underlay + bright dashed overlay until the leg is complete. This keeps the drawn line aligned with the skater even when the timeline gap is longer than the ~`length / glideSpeed` estimate.

## Timeline (non-playback UX)

- **Music lane:** waveform from attached audio (`MusicWaveformLane`); beat grid toggle on lane label.
- **Zoom:** Playhead-anchored wheel zoom (⌘/Ctrl+scroll); ruler-row stepper with editable `×` readout; scroll pans when zoomed (`timelineView.ts`, `TimelineZoomControls`).
- Timeline clips do **not** dim during playback — reveal is rink-only.

## CI

- `app/scripts/skater-trajectory-test.ts` — position at hold/glide, reveal fraction, gap vs clip duration, smooth extrapolation.
- `app/scripts/music-playback-test.ts`, `music-pack-test.ts`; `scripts/music_pack_test.py`.
- Wired in `scripts/ci_gate.py`.

## Related

- `docs/MUSIC_PLAN.md` — import, beat editor, pack format
- `docs/PACKAGE.md` — hybrid audio (`embedAudio`)
- `docs/ICE_COVERAGE.md` — planned coverage (shares path leg extraction via `extractLegSegments`)
