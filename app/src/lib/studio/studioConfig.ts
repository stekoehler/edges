/** Studio UI preferences (local, not in .edges export). */

import { writable } from 'svelte/store'

export type PaneLayoutMode = 'docked' | 'floating'

export interface StudioConfig {
  /** When true, timeline drags/placements that cut into path glide time are rejected. */
  blockPathTimeOverlap: boolean
  /** Faint dwell heatmap over the rink sheet. */
  showIceCoverageHeatmap: boolean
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
}

const STORAGE_KEY = 'edges.studio.prefs.v2'

const DEFAULTS: StudioConfig = {
  blockPathTimeOverlap: false,
  showIceCoverageHeatmap: false,
  snapToBeat: false,
  showBeatGrid: false,
  paneLayoutMode: 'docked',
  floatPanesManual: false,
  dockPanesManual: false,
}

export function loadStudioConfig(): StudioConfig {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return { ...DEFAULTS }
    const parsed = JSON.parse(raw) as Partial<StudioConfig>
    return { ...DEFAULTS, ...parsed }
  } catch {
    return { ...DEFAULTS }
  }
}

function saveStudioConfig(config: StudioConfig) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(config))
  } catch {
    /* ignore */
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
