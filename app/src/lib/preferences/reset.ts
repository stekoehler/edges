/** Per-section reset for coach-local preferences (WP-B). */

import { get } from 'svelte/store'

import { athleteProfile, setAthleteProfile } from '../document/domains/athleteStore'
import { resetDurationDefaults, getDurationDefaults, getElementDurationOverrides } from './durationPrefs'
import { getGlyphGlow, getGlyphOverrides, getGlyphOutlineSelection, getGlyphScale, resetGlyphOverrides } from './glyphPrefs'
import { clearDockLayoutStorage } from '../studio/dockLayout'
import {
  durationDefaultsAtDefaults,
  elementDurationOverridesAtDefaults,
} from '../studio/durationDefaults'
import { GLYPH_GLOW_DEFAULT, GLYPH_SIZE_DEFAULT } from '../studio/glyphs'
import { clearPaneLayoutStorage } from '../studio/layout'
import { LAYOUT_GEOMETRY_RESET_EVENT } from './layoutPrefs'
import {
  defaultStudioThemePrefs,
  resetStudioThemePrefs,
  studioTheme,
  type StudioThemePrefs,
} from '../studio/studioTheme'
import { DEFAULT_STUDIO_CONFIG, setStudioConfig, studioConfig, type StudioConfig } from '../studio/studioConfig'
import { initUiScaleFromPrefs } from '../studio/uiScalePrefs'
import type { AthleteProfile } from '../types-athlete'
import { DEFAULT_ATHLETE_PLANNING } from './athletePrefs'
import { glyphPrefOverridesMatchShipped, loadCoachPrefsDocument, writeCoachPrefsStudio } from './coachPrefs'
import { resetStudioShortcuts, shortcutsAtDefaults } from './shortcutPrefs'
import type { PreferenceSection } from './types'

export function studioSectionAtDefaults(current = get(studioConfig)): boolean {
  const d = DEFAULT_STUDIO_CONFIG
  return (
    shortcutsAtDefaults() &&
    current.blockPathTimeOverlap === d.blockPathTimeOverlap &&
    current.showIceCoverageHeatmap === d.showIceCoverageHeatmap &&
    current.showPathDirectionMarkers === d.showPathDirectionMarkers &&
    current.showSkaterLivePin === d.showSkaterLivePin &&
    current.rinkMarkerZoomCoupling === d.rinkMarkerZoomCoupling &&
    current.showElementNumbering === d.showElementNumbering &&
    current.showChapterMarkerColors === d.showChapterMarkerColors &&
    current.showTimelineChapters === d.showTimelineChapters &&
    current.showTimelineNotes === d.showTimelineNotes &&
    current.minimizeMusicLane === d.minimizeMusicLane &&
    current.uiScale === d.uiScale &&
    current.ignoreRosterGating === d.ignoreRosterGating
  )
}

/** Rink-line/auto-path/ripple toggles edited on the Personalization tab — a distinct section
 *  from `studioSectionAtDefaults` (those fields live on the Studio tab); previously checked by
 *  `studioSectionAtDefaults` with no matching reset, so "Reset Studio section" could light up
 *  from a Personalization-tab edit and do nothing about it. */
export function personalizationSectionAtDefaults(
  current: Pick<
    StudioConfig,
    | 'rinkLinePreset'
    | 'showHockeyMarkers'
    | 'autoPathOnPlacement'
    | 'placeAtDanglingPathTip'
    | 'freehandPathDrawDefault'
    | 'autoSavePaths'
    | 'autoRefitPathGlide'
    | 'rippleTimelineMoves'
  > = get(studioConfig),
): boolean {
  const d = DEFAULT_STUDIO_CONFIG
  return (
    current.rinkLinePreset === d.rinkLinePreset &&
    current.showHockeyMarkers === d.showHockeyMarkers &&
    current.autoPathOnPlacement === d.autoPathOnPlacement &&
    current.placeAtDanglingPathTip === d.placeAtDanglingPathTip &&
    current.freehandPathDrawDefault === d.freehandPathDrawDefault &&
    current.autoSavePaths === d.autoSavePaths &&
    current.autoRefitPathGlide === d.autoRefitPathGlide &&
    current.rippleTimelineMoves === d.rippleTimelineMoves
  )
}

export function timelineSectionAtDefaults(current = get(studioConfig)): boolean {
  const d = DEFAULT_STUDIO_CONFIG
  return (
    current.snapToBeat === d.snapToBeat &&
    current.showBeatGrid === d.showBeatGrid &&
    current.showTimelineChapters === d.showTimelineChapters &&
    current.showTimelineNotes === d.showTimelineNotes &&
    current.minimizeMusicLane === d.minimizeMusicLane &&
    durationDefaultsAtDefaults(getDurationDefaults()) &&
    elementDurationOverridesAtDefaults(getElementDurationOverrides())
  )
}

export function layoutSectionAtDefaults(current = get(studioConfig)): boolean {
  const d = DEFAULT_STUDIO_CONFIG
  return (
    current.paneLayoutMode === d.paneLayoutMode &&
    current.floatPanesManual === d.floatPanesManual &&
    current.dockPanesManual === d.dockPanesManual
  )
}

function themePrefsAtDefaults(prefs: StudioThemePrefs): boolean {
  const defaults = defaultStudioThemePrefs()
  return (
    JSON.stringify(prefs.anchors) === JSON.stringify(defaults.anchors) &&
    JSON.stringify(prefs.material) === JSON.stringify(defaults.material) &&
    JSON.stringify(prefs.system) === JSON.stringify(defaults.system) &&
    prefs.mode === defaults.mode &&
    JSON.stringify(prefs.chromaDerive) === JSON.stringify(defaults.chromaDerive)
  )
}

export function appearanceSectionAtDefaults(current = get(studioTheme).prefs): boolean {
  return themePrefsAtDefaults(current)
}

export function glyphsSectionAtDefaults(
  current = getGlyphOverrides(),
  scale = getGlyphScale(),
  outlineSelection = getGlyphOutlineSelection(),
  glow = getGlyphGlow(),
): boolean {
  return (
    glyphPrefOverridesMatchShipped(current) &&
    scale === GLYPH_SIZE_DEFAULT &&
    outlineSelection === 'none' &&
    glow === GLYPH_GLOW_DEFAULT
  )
}

export function athletePlanningAtDefaults(profile: AthleteProfile | null = get(athleteProfile)): boolean {
  if (!profile?.planning) return true
  const p = profile.planning
  return (
    (p.glideSpeedPreset ?? 'auto') === DEFAULT_ATHLETE_PLANNING.glideSpeedPreset &&
    p.glideSpeedMps == null &&
    p.defaultSuccessRate == null &&
    (p.minStretchIndex ?? 0) === 0 &&
    (p.minZoneFraction ?? 0) === 0
  )
}

/** Reset dock splits, minimized state, and floating pane positions. */
export function resetLayoutGeometryPreferences(): void {
  clearDockLayoutStorage()
  clearPaneLayoutStorage()
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(LAYOUT_GEOMETRY_RESET_EVENT))
  }
}

/** Reset one settings section. Identity keys and document data are never touched. */
export function resetPreferencesSection(section: PreferenceSection): void {
  if (section === 'personalization') {
    const doc = loadCoachPrefsDocument(DEFAULT_STUDIO_CONFIG)
    const nextStudio = { ...doc.studio }
    nextStudio.rinkLinePreset = DEFAULT_STUDIO_CONFIG.rinkLinePreset
    nextStudio.showHockeyMarkers = DEFAULT_STUDIO_CONFIG.showHockeyMarkers
    nextStudio.autoPathOnPlacement = DEFAULT_STUDIO_CONFIG.autoPathOnPlacement
    nextStudio.placeAtDanglingPathTip = DEFAULT_STUDIO_CONFIG.placeAtDanglingPathTip
    nextStudio.freehandPathDrawDefault = DEFAULT_STUDIO_CONFIG.freehandPathDrawDefault
    nextStudio.autoSavePaths = DEFAULT_STUDIO_CONFIG.autoSavePaths
    nextStudio.autoRefitPathGlide = DEFAULT_STUDIO_CONFIG.autoRefitPathGlide
    nextStudio.rippleTimelineMoves = DEFAULT_STUDIO_CONFIG.rippleTimelineMoves
    writeCoachPrefsStudio(nextStudio)
    setStudioConfig(nextStudio)
    return
  }

  if (section === 'studio' || section === 'timeline' || section === 'layout') {
    const doc = loadCoachPrefsDocument(DEFAULT_STUDIO_CONFIG)
    const nextStudio = { ...doc.studio }
    if (section === 'studio') {
      nextStudio.blockPathTimeOverlap = DEFAULT_STUDIO_CONFIG.blockPathTimeOverlap
      nextStudio.showIceCoverageHeatmap = DEFAULT_STUDIO_CONFIG.showIceCoverageHeatmap
      nextStudio.showPathDirectionMarkers = DEFAULT_STUDIO_CONFIG.showPathDirectionMarkers
      nextStudio.showSkaterLivePin = DEFAULT_STUDIO_CONFIG.showSkaterLivePin
      nextStudio.rinkMarkerZoomCoupling = DEFAULT_STUDIO_CONFIG.rinkMarkerZoomCoupling
      nextStudio.showElementNumbering = DEFAULT_STUDIO_CONFIG.showElementNumbering
      nextStudio.showChapterMarkerColors = DEFAULT_STUDIO_CONFIG.showChapterMarkerColors
      nextStudio.uiScale = DEFAULT_STUDIO_CONFIG.uiScale
      writeCoachPrefsStudio(nextStudio)
      setStudioConfig(nextStudio)
      initUiScaleFromPrefs(nextStudio.uiScale)
      resetStudioShortcuts()
      return
    } else if (section === 'timeline') {
      nextStudio.snapToBeat = DEFAULT_STUDIO_CONFIG.snapToBeat
      nextStudio.showBeatGrid = DEFAULT_STUDIO_CONFIG.showBeatGrid
      nextStudio.showTimelineChapters = DEFAULT_STUDIO_CONFIG.showTimelineChapters
      nextStudio.showTimelineNotes = DEFAULT_STUDIO_CONFIG.showTimelineNotes
      nextStudio.minimizeMusicLane = DEFAULT_STUDIO_CONFIG.minimizeMusicLane
      writeCoachPrefsStudio(nextStudio)
      setStudioConfig(nextStudio)
      resetDurationDefaults()
      return
    } else {
      nextStudio.paneLayoutMode = DEFAULT_STUDIO_CONFIG.paneLayoutMode
      nextStudio.floatPanesManual = DEFAULT_STUDIO_CONFIG.floatPanesManual
      nextStudio.dockPanesManual = DEFAULT_STUDIO_CONFIG.dockPanesManual
    }
    writeCoachPrefsStudio(nextStudio)
    setStudioConfig(nextStudio)
    return
  }

  if (section === 'appearance') {
    resetStudioThemePrefs()
    return
  }

  if (section === 'glyphs') {
    resetGlyphOverrides()
    return
  }

  if (section === 'athlete') {
    const profile = get(athleteProfile)
    if (!profile) return
    setAthleteProfile({
      ...profile,
      planning: { ...DEFAULT_ATHLETE_PLANNING },
    })
  }
}
