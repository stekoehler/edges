# Music Pipeline — Build Plan

*Roadmap #5, the last core desktop piece. Choreography is time-and-music; today the Studio runs on a
silent placeholder and an empty beatMap. This makes music real: import → play/scrub → beat/phrase →
timeline grid → swappable cut.*

## Two locked decisions (shape everything)

### 1. Audio packaging = HYBRID (referenced while working, embed on export-to-share)
Best of both: tiny working files + self-contained transmission.
- **Working/default:** `.edges` stores `audioRef` (hash + local pointer). Files stay kilobytes.
- **Export-to-share:** an explicit "include audio" option packs the audio INTO the shared artifact so a
  receiving coach gets one self-contained file.
- **THE invariant that makes hybrid safe:** audio packaging is a TRANSPORT detail, never a timing input.
  The beatMap and every element's timing are IDENTICAL whether audio is embedded or referenced. A
  referenced program and its embedded twin must score and time identically — else it's two formats
  pretending to be one. A program that arrives music-less still has full choreography + timing +
  beatMap; it's just silent until reunited with audio.

### 2. Beat detection = ASSIST-ONLY (suggest, coach corrects, correction is truth)
Keeps music from becoming a research swamp. The machine never has to be RIGHT, only close enough to
save typing.
- Detection proposes a beat/phrase grid; coach confirms/nudges/overrides; the corrected grid is truth.
- Poor detection on a hard track → coach marks manually; nothing breaks. Graceful degradation.
- Do NOT chase perfect automatic detection — that's the timeline-swallowing trap.

## The beatMap (keep this shape in view from M1)
The beatMap maps between the two clocks: **seconds** (audio truth, what elements are anchored in) and
**musical beats/phrases** (choreographic intent). It records tempo across the track so "beat 64" ↔
"0:58" converts both ways.
- **Derived-layer principle:** treat musical time as DERIVED from the beatMap, not baked into each
  element. Elements anchor in seconds; their beat position is computed via the beatMap. This is cheap to
  honor now and annoying to retrofit.
- **The payoff (M5):** swap the beatMap → retime the whole program to a new music cut WITHOUT rewriting
  any element's musical intent. Elements keep "on the chorus downbeat"; their second-values recompute.
- Not needed for "desktop done" — but hold the shape so it stays free.

## Phases

### M1 — Import (the real finish-line piece, with M2)
- Attach an audio file to the program; compute `audioRef` hash; store pointer. Replace the silent-WAV
  placeholder in `prepareProgramExport`.
- Hybrid: reference by default; "include audio on export" option packs it into the shared `.edges`.
- Workspace restore reunites a referenced program with its local audio blob (already has a blob-restore
  path; wire real audio through it).
- Invariant test: embedded vs referenced round-trip → identical timing/score (CI).

### M2 — Playback (the other half of "done")
- Reliable play / pause / scrub — timeline playhead ↔ `<audio>` in lockstep, both directions.
- Remove the 2s placeholder-duration clamp; real duration drives the timeline extent.
- Scrub the timeline → audio seeks; play audio → playhead advances; no drift.
- This + M1 = desktop is genuinely complete. M3–M5 are enhancement.

### M3 — Analysis (assist-only)
- Tempo/beat detection → proposes `music.beatMap`. Phrase-boundary suggestion → `music.phrases`.
- Presented as a suggested grid the coach accepts/edits. Manual add/move/delete beats + phrases.
- Modest by design: a decent first guess, fully overridable. No cleverness arms race.
- **Tier 1 shipped (2026-07-24):** `web-audio-beat-detector` when available (`guess` → BPM +
  `beatOffsetSec`; windowed `analyze` → multi-segment tempo map via `beatMapFit.ts`). On library load
  failure or analysis error, falls back to the legacy onset-median heuristic (single BPM row). See
  **Beat detection tiers** below.

### M4 — Timeline grid
- Beat grid on the timeline ruler (from the confirmed beatMap). Phrase bands.
- Optional snap-to-beat when placing/moving elements (toggle — coaches who don't want it, off).
- Element `beat` anchors become visible/editable; the "lands on the downbeat" intent is now shown.

### M5 — Swap (the beatMap payoff)
- beatMap as a separate, swappable layer: import a new cut / adjust tempo map → elements retime by
  musical intent, second-values recompute, choreography relationships preserved.
- Depends only on having honored the derived-layer principle throughout. Elegant, later.

## "Done" lines (not gates — this is a labor of love, but useful markers)
- **Desktop complete = M1 + M2.** Real audio in, reliable synced playback. That's the finish line for
  "the desktop version is done."
- **M3 deliberately modest** — assist, not autopilot.
- **M4/M5 = nice, whenever.** M5 stays free if the derived-layer shape is held from M1.

## Explicitly NOT in scope
- Auto-choreography from audio (LLM stretch, O19).
- Video sync (filed separately).
- Perfect/automatic beat detection as a correctness requirement (assist-only by design).
- Embedding audio in the working file by default (hybrid: only on export-to-share).

## Reuse / ties
`audioRef` + hash already in the `.edges` pack; `prepareProgramExport` (reference export by default);
workspace blob-restore + IndexedDB `audio` cache by `audioRef`; `docs/DESIGN.md` (two-clock time model,
beatMap). Parity via `ci_gate.py` (`music_pack_test.py` + `music-pack-test.ts`).

## File map (implemented)

| Area | Path |
|------|------|
| Types + beat math | `app/src/lib/music/` |
| Tier-1 detect + legacy fallback | `beatDetect.ts`, `beatMapFit.ts` |
| Attach + cache | `attachMusic.ts`, `audioCache.ts` (IDB via `documentAutosave.ts`) |
| Hybrid pack | `app/src/lib/package/edges.ts`, `scripts/package_lib.py` |
| Import UI | `MusicControls.svelte` (top bar) |
| Export UI | `ExportControls.svelte` — **Include music** checkbox |
| Beat editor | `MusicBeatPanel.svelte` — manual grid + **Suggest beats** |
| Timeline grid | `TrackTimeline.svelte` — bar/beat ruler when `beatMap` set |
| Snap toggle | `studioConfig.snapToBeat` |

## Acceptance checklists

### M1 — Import + hybrid packaging
- [x] Attach MP3/M4A/WAV → play enabled, real duration in timeline
- [ ] **Manual smoke:** attach a local MP3 (e.g. under `samples/` — gitignored) → real duration in timeline
- [x] Autosave restore reunites program + audio (workspace + audio cache by hash)
- [x] Reference `.edges` < 50KB; embedded includes audio; same `beatMap`/events after unpack
- [x] `audioRef` mismatch fails loud on unpack

### M2 — Playback sync
- [x] Scrub while paused → audio position updates
- [x] Duration from `<audio>` metadata updates `program.music.durationSec`
- [x] Removed 2s placeholder clamp in `prepareProgramExport`
- [ ] Manual: no drift over 60s continuous play (±100ms)

### M3 — Analysis (assist-only)
- [x] Manual beatMap editor (Music grid panel) — includes **Beat 0** offset on first row
- [x] Suggest beats — `web-audio-beat-detector` with legacy fallback
- [x] `beatOffsetSec` on first segment + dynamic tempo segments (windowed analyze)
- [x] `beatAtSec` / `secAtBeat` round-trip in CI (incl. offset + multi-segment)

### M4 — Timeline grid
- [x] Ruler shows bars/beats from saved beatMap
- [x] Snap-to-beat toggle affects placement (`studioConfig.snapToBeat`)

### M5 — Swap
- [ ] Not implemented (separate milestone)

## Beat detection tiers

Assist-only by design — coach correction remains truth. Tiers describe engineering depth, not a
correctness guarantee.

### Tier 1 — shipped
- **Library:** `web-audio-beat-detector` (`guess` for global BPM + first-beat offset; windowed
  `analyze` for tempo-change hints).
- **Schema:** `beatOffsetSec` on the first `beatMap` row (wall-clock second of musical beat 0).
- **Fitting:** `beatMapFit.ts` merges window readings into piecewise-constant segments (~4% tolerance).
- **Fallback:** if the library fails to load or throws, `beatDetect.ts` uses the original onset-median
  heuristic (single BPM row, no offset) — still sufficient for manual correction.
- **Verify:** toggle beat grid on the music lane; nudge **Beat 0** in Music grid if phase looks wrong.
- **CI:** `app/scripts/beat-map-tier1-test.ts`.

### Tier 2 — deferred
- Per-region re-suggest without wiping manual edits; drag-to-nudge grid on waveform; expanded gold-set
  eval on real skating cuts (~20 tracks); smarter segment boundaries aligned to bar lines.
- **Estimate:** ~2–3 weeks when prioritized.

### Tier 3 — deferred / likely out of scope
- Reliable tracking on rubato, orchestral, and ambiguous edits; explicit beat timestamp layer; phrase
  auto-suggestion. Treat as research — not a Studio gate.

