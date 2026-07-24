/** Per-section reset for coach-local preferences (WP-B). */

import { get } from 'svelte/store'

import { studioConfig, DEFAULT_STUDIO_CONFIG, setStudioConfig } from '../studio/studioConfig'
import type { PreferenceSection } from './types'
import { loadCoachPrefsDocument, writeCoachPrefsStudio } from './coachPrefs'

export function studioSectionAtDefaults(current = get(studioConfig)): boolean {
  const d = DEFAULT_STUDIO_CONFIG
  return (
    current.blockPathTimeOverlap === d.blockPathTimeOverlap &&
    current.showIceCoverageHeatmap === d.showIceCoverageHeatmap
  )
}

export function timelineSectionAtDefaults(current = get(studioConfig)): boolean {
  const d = DEFAULT_STUDIO_CONFIG
  return current.snapToBeat === d.snapToBeat && current.showBeatGrid === d.showBeatGrid
}

/** Reset one settings section. Layout/appearance/athlete expand in later WPs. */
export function resetPreferencesSection(section: PreferenceSection): void {
  if (section === 'studio' || section === 'timeline') {
    const doc = loadCoachPrefsDocument(DEFAULT_STUDIO_CONFIG)
    const nextStudio = { ...doc.studio }
    if (section === 'studio') {
      nextStudio.blockPathTimeOverlap = DEFAULT_STUDIO_CONFIG.blockPathTimeOverlap
      nextStudio.showIceCoverageHeatmap = DEFAULT_STUDIO_CONFIG.showIceCoverageHeatmap
    } else {
      nextStudio.snapToBeat = DEFAULT_STUDIO_CONFIG.snapToBeat
      nextStudio.showBeatGrid = DEFAULT_STUDIO_CONFIG.showBeatGrid
    }
    writeCoachPrefsStudio(nextStudio)
    setStudioConfig(nextStudio)
    return
  }

  if (section === 'layout') {
    const doc = loadCoachPrefsDocument(DEFAULT_STUDIO_CONFIG)
    const nextStudio = {
      ...doc.studio,
      paneLayoutMode: DEFAULT_STUDIO_CONFIG.paneLayoutMode,
      floatPanesManual: DEFAULT_STUDIO_CONFIG.floatPanesManual,
      dockPanesManual: DEFAULT_STUDIO_CONFIG.dockPanesManual,
    }
    writeCoachPrefsStudio(nextStudio)
    setStudioConfig(nextStudio)
  }
}
