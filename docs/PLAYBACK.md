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
| `app/src/lib/studio/skaterTrajectory.ts` | Skater position + accent context at `t`; map reveal progress |
| `app/src/lib/studio/skaterMarkerMotion.ts` | Phase-synced hop / spin / pulse transforms |
| `app/src/lib/studio/skaterMarker.ts` | Pin SVG geometry + default size |
| `app/src/lib/studio/pathTimeline.ts` | Path glide clips on the Movement lane (physics duration) |

## Rink skater

### Live pin (accent motion)

Success-colored **location pin** with the athlete initial on `ProgramMap` (`SkaterLiveMarker.svelte`). Driven by `skaterPlaybackContextAtSec` — position plus accent + phase within the active hold/glide segment.

| Accent | When | Motion |
|--------|------|--------|
| `hop` | Jump holds | Whole pin lifts once (compressed airtime ~0.45s or first 35% of slot) |
| `spin` | Spin holds | Initial letter rotates; pin stays upright (~1 turn / 2s, clamped) |
| `pulse` | Steps, poses, other holds | One inhale–exhale over element duration |
| `glide` | Between elements | Lighter single-cycle pulse |

Transforms are **phase-synced** to segment progress (not free-running CSS). `prefers-reduced-motion` → static pin.

**Visibility:** pin is **always shown during playback**. Top-bar **Athlete Pin · Show | Hide** (`showSkaterLivePin` in `studioConfig`, default Show) only affects the paused/scrub state — Hide clears the pin until Play resumes.

Default pin size: `SKATER_PIN_DEFAULT_SIZE_PX` in `skaterMarker.ts` (40% above the prior 28px dot).

### Position

While `isPlaying` (or paused with Show):

- Pin at `skaterPlaybackContextAtSec(events, t, glideSpeedMps)` (pose API: `skaterPlaybackAtSec`).
- Position is built from ordered events: **hold** at element anchors during each event window; **glide** along drawn `pathCurve` legs (or straight lerp) across the **full gap** from prior element end → next element start.
- **Smooth motion:** `smoothPlayhead.ts` extrapolates real-time between audio `timeupdate` updates during play.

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

- `app/scripts/skater-trajectory-test.ts` — position at hold/glide, reveal fraction, gap vs clip duration, smooth extrapolation, jump accent.
- `app/scripts/skater-marker-motion-test.ts` — accent transforms + playback context accents.
- `app/scripts/skater-marker-test.ts` — pin initial helper.
- `app/scripts/music-playback-test.ts`, `music-pack-test.ts`; `scripts/music_pack_test.py`.
- Wired in `scripts/ci_gate.py`.

## Related

- `docs/MUSIC_PLAN.md` — import, beat editor, pack format
- `docs/PACKAGE.md` — hybrid audio (`embedAudio`)
- `docs/ICE_COVERAGE.md` — planned coverage (shares path leg extraction via `extractLegSegments`)
