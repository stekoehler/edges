/** Studio UI preferences (local, not in .edges export). */

import { writable } from 'svelte/store'

export interface StudioConfig {
  /** When true, timeline drags/placements that cut into path glide time are rejected. */
  blockPathTimeOverlap: boolean
  /** Faint dwell heatmap over the rink sheet. */
  showIceCoverageHeatmap: boolean
  /** Quantize timeline placement to nearest beat from beatMap. */
  snapToBeat: boolean
  /** Overlay bar/beat grid on the music waveform lane. */
  showBeatGrid: boolean
}

const STORAGE_KEY = 'edges.studio.prefs.v2'

const DEFAULTS: StudioConfig = {
  blockPathTimeOverlap: false,
  showIceCoverageHeatmap: false,
  snapToBeat: false,
  showBeatGrid: false,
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
