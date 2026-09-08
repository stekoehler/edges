/** Studio UI preferences (local, not in .edges export). */

import { writable } from 'svelte/store'

import { loadCoachPrefsDocument, writeCoachPrefsStudio } from '../preferences/coachPrefs'
import type { UiScale } from './uiScale'
import {
  isRinkLinePreset,
  normalizeRinkPrefs,
  type RinkLinePreset,
} from '../rink/rinkMarkings'
import {
  RINK_MARKER_ZOOM_COUPLING_DEFAULT,
  snapRinkMarkerZoomCoupling,
} from './rinkMarkerZoom'
import {
  PATH_SNAP_RADIUS_DEFAULT_M,
  setPathSnapRadiusM,
  snapPathSnapRadius,
} from './pathSnapRadius'
export type PaneLayoutMode = 'docked' | 'floating'

export interface StudioConfig {
  /** When true, timeline drags/placements that cut into path glide time are rejected. */
  blockPathTimeOverlap: boolean
  /** Faint dwell heatmap over the rink sheet. */
  showIceCoverageHeatmap: boolean
  /** Chevron markers along paths showing skate direction. */
  showPathDirectionMarkers: boolean
  /** Show athlete pin at playhead when playback is paused (always on during playback). */
  showSkaterLivePin: boolean
  /** How much rink glyphs + labels grow with canvas zoom (0 = off, 1 = full rink coupling). */
  rinkMarkerZoomCoupling: number
  /** Sequence numbers beside rink element markers. */
  showElementNumbering: boolean
  /** Progressive chapter rings on element markers (when program has 2+ chapters). */
  showChapterMarkerColors: boolean
  /** Transverse line placement — ISU quarter vs hockey presets. */
  rinkLinePreset: RinkLinePreset
  /** Goal lines + face-off circles (IIHF/NHL presets only). */
  showHockeyMarkers: boolean
  /** Quantize timeline placement to nearest beat from beatMap. */
  snapToBeat: boolean
  /** Overlay bar/beat grid on the music waveform lane. */
  showBeatGrid: boolean
  /** Docked flush grid vs absolute floating panes. */
  paneLayoutMode: PaneLayoutMode
  /** User explicitly enabled Float panes — blocks auto re-dock on wide viewport. */
  floatPanesManual: boolean
  /** User explicitly chose fixed dock — blocks auto-float on narrow viewport. */
  dockPanesManual: boolean
  /**
   * Auto-draw a straight blade path from the previous element when staging a new one with no
   * hand-drawn path already reaching it. Distinct from placeAtDanglingPathTip: this one invents
   * geometry that was never drawn.
   */
  autoPathOnPlacement: boolean
  /**
   * "Anchor, draw ahead, then place" workflow: a newly staged element defaults onto the tip of
   * an already-drawn-but-unresolved (dangling) path, and that hand-drawn geometry then resolves
   * onto it instead of being dropped as stale on repair. Distinct from autoPathOnPlacement, which
   * invents brand-new straight geometry the coach never drew.
   */
  placeAtDanglingPathTip: boolean
  /** New draw sessions start in freehand (sketch a stroke) rather than click-to-add-point mode. */
  freehandPathDrawDefault: boolean
  /** Commit path edits when leaving draw mode (Esc still cancels). */
  autoSavePaths: boolean
  /** How close a drawn point must be to an element anchor to link to it (metres). */
  pathSnapRadiusM: number
  /** Push the path target later on the timeline when glide needs more gap. */
  autoRefitPathGlide: boolean
  /** Shift later timeline events when an earlier one moves (preserve gaps). */
  rippleTimelineMoves: boolean
  /** Show the Chapters lane on the timeline. */
  showTimelineChapters: boolean
  /** Show the Notes lane on the timeline. */
  showTimelineNotes: boolean
  /** Collapse the music lane to standard lane height (waveform still visible). */
  minimizeMusicLane: boolean
  /** UI density preset — typography + control geometry scale. */
  uiScale: UiScale
  /** Skip "unknown to this athlete" warnings on element chips (no profile, or coach doesn't track one). */
  ignoreRosterGating: boolean
}

/** @deprecated Legacy key — reads migrate into coachPrefs.v1 on first load. */
const LEGACY_STORAGE_KEY = 'edges.studio.prefs.v2'

export const DEFAULT_STUDIO_CONFIG: StudioConfig = {
  blockPathTimeOverlap: false,
  showIceCoverageHeatmap: false,
  showPathDirectionMarkers: false,
  showSkaterLivePin: true,
  rinkMarkerZoomCoupling: RINK_MARKER_ZOOM_COUPLING_DEFAULT,
  showElementNumbering: true,
  showChapterMarkerColors: true,
  rinkLinePreset: 'isu_quarter',
  showHockeyMarkers: false,
  snapToBeat: false,
  showBeatGrid: false,
  paneLayoutMode: 'floating',
  floatPanesManual: true,
  dockPanesManual: false,
  autoPathOnPlacement: false,
  placeAtDanglingPathTip: true,
  freehandPathDrawDefault: true,
  autoSavePaths: true,
  pathSnapRadiusM: PATH_SNAP_RADIUS_DEFAULT_M,
  autoRefitPathGlide: true,
  rippleTimelineMoves: false,
  showTimelineChapters: true,
  showTimelineNotes: true,
  minimizeMusicLane: true,
  uiScale: 'default',
  ignoreRosterGating: false,
}

export function normalizeStudioConfig(config: StudioConfig): StudioConfig {
  const legacy = config as StudioConfig & { scaleMarkersWithRinkZoom?: boolean }
  let coupling = config.rinkMarkerZoomCoupling
  if (coupling == null) {
    coupling = legacy.scaleMarkersWithRinkZoom ? 0.5 : RINK_MARKER_ZOOM_COUPLING_DEFAULT
  }
  const { scaleMarkersWithRinkZoom: _legacy, ...rest } = legacy
  const rinkPrefs = normalizeRinkPrefs(
    isRinkLinePreset(rest.rinkLinePreset) ? rest.rinkLinePreset : 'isu_quarter',
    rest.showHockeyMarkers ?? false,
  )
  return {
    ...rest,
    rinkLinePreset: rinkPrefs.preset,
    showHockeyMarkers: rinkPrefs.showHockeyMarkers,
    rinkMarkerZoomCoupling: snapRinkMarkerZoomCoupling(coupling ?? RINK_MARKER_ZOOM_COUPLING_DEFAULT),
    pathSnapRadiusM: snapPathSnapRadius(rest.pathSnapRadiusM ?? PATH_SNAP_RADIUS_DEFAULT_M),
  }
}

export function loadStudioConfig(): StudioConfig {
  return normalizeStudioConfig(loadCoachPrefsDocument(DEFAULT_STUDIO_CONFIG).studio)
}

function saveStudioConfig(config: StudioConfig) {
  writeCoachPrefsStudio(config)
  try {
    localStorage.setItem(LEGACY_STORAGE_KEY, JSON.stringify(config))
  } catch {
    /* legacy mirror for rollback during migration window */
  }
}

export const studioConfig = writable<StudioConfig>(DEFAULT_STUDIO_CONFIG)

/** Push the coach's radius into pathDraw, which stays headless and cannot read a store. */
studioConfig.subscribe((config) => setPathSnapRadiusM(config.pathSnapRadiusM))

/** Hydrate from coach prefs after module graph loads (avoids coachPrefs init cycle). */
export function syncStudioConfigFromCoachPrefs(): void {
  studioConfig.set(loadStudioConfig())
}

if (typeof globalThis !== 'undefined') {
  queueMicrotask(() => {
    try {
      syncStudioConfigFromCoachPrefs()
    } catch {
      /* headless scripts may hydrate explicitly */
    }
  })
}

export function setStudioConfig(patch: Partial<StudioConfig>) {
  studioConfig.update((current) => {
    const next = normalizeStudioConfig({ ...current, ...patch })
    saveStudioConfig(next)
    return next
  })
}

/** User-driven layout switch (header toggle, Config). Auto-resize uses setStudioConfig directly. */
export function setPaneLayoutMode(mode: PaneLayoutMode) {
  if (mode === 'floating') {
    setStudioConfig({ paneLayoutMode: 'floating', floatPanesManual: true, dockPanesManual: false })
  } else {
    setStudioConfig({ paneLayoutMode: 'docked', floatPanesManual: false, dockPanesManual: true })
  }
}
