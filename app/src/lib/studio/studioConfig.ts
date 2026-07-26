/** Studio UI preferences (local, not in .edges export). */

import { writable } from 'svelte/store'

import { loadCoachPrefsDocument, writeCoachPrefsStudio } from '../preferences/coachPrefs'
import type { UiScale } from './uiScale'
export type PaneLayoutMode = 'docked' | 'floating'

export interface StudioConfig {
  /** When true, timeline drags/placements that cut into path glide time are rejected. */
  blockPathTimeOverlap: boolean
  /** Faint dwell heatmap over the rink sheet. */
  showIceCoverageHeatmap: boolean
  /** Chevron markers along paths showing skate direction. */
  showPathDirectionMarkers: boolean
  /** Sequence numbers beside rink element markers. */
  showElementNumbering: boolean
  /** Progressive chapter rings on element markers (when program has 2+ chapters). */
  showChapterMarkerColors: boolean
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
  /** Draw a straight path from the previous element when staging on ice. */
  autoPathOnPlacement: boolean
  /** Commit path edits when leaving draw mode (Esc still cancels). */
  autoSavePaths: boolean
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
}

/** @deprecated Legacy key — reads migrate into coachPrefs.v1 on first load. */
const LEGACY_STORAGE_KEY = 'edges.studio.prefs.v2'

export const DEFAULT_STUDIO_CONFIG: StudioConfig = {
  blockPathTimeOverlap: false,
  showIceCoverageHeatmap: false,
  showPathDirectionMarkers: false,
  showElementNumbering: false,
  showChapterMarkerColors: true,
  snapToBeat: false,
  showBeatGrid: false,
  paneLayoutMode: 'docked',
  floatPanesManual: false,
  dockPanesManual: false,
  autoPathOnPlacement: true,
  autoSavePaths: true,
  autoRefitPathGlide: true,
  rippleTimelineMoves: false,
  showTimelineChapters: true,
  showTimelineNotes: true,
  minimizeMusicLane: false,
  uiScale: 'default',
}

export function loadStudioConfig(): StudioConfig {
  return loadCoachPrefsDocument(DEFAULT_STUDIO_CONFIG).studio
}

function saveStudioConfig(config: StudioConfig) {
  writeCoachPrefsStudio(config)
  try {
    localStorage.setItem(LEGACY_STORAGE_KEY, JSON.stringify(config))
  } catch {
    /* legacy mirror for rollback during migration window */
  }
}

export const studioConfig = writable<StudioConfig>(loadStudioConfig())

export function setStudioConfig(patch: Partial<StudioConfig>) {
  studioConfig.update((current) => {
    const next = { ...current, ...patch }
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
