/**
 * Coach-local section adapters — allow-listed read/validate/apply for settings export.
 */

import { get } from 'svelte/store'

import { athleteProfile } from '../document/domains/athleteStore'
import { grantConsent } from '../governance/consent'
import { defaultDockLayout, loadDockLayout, saveDockLayout } from '../studio/dockLayout'
import type { PaneLayout } from '../studio/layout'
import {
  DEFAULT_STUDIO_CONFIG,
  normalizeStudioConfig,
  setStudioConfig,
} from '../studio/studioConfig'
import {
  loadStudioThemePrefs,
  setStudioThemePrefs,
  studioTheme,
  type StudioThemePrefs,
} from '../studio/studioTheme'
import { initUiScaleFromPrefs } from '../studio/uiScalePrefs'
import { loadUserThemes, replaceUserThemes, type ThemeBundle } from '../studio/userThemes'
import { normalizeImportedAthleteProfile, type AthleteProfile } from '../types-athlete'
import {
  migrateLegacyGlyphOverrides,
  setRuntimeGlyphOverrides,
  GLYPH_OUTLINE_COLOR_DEFAULT,
  type GlyphOutlineSelection,
} from '../studio/glyphRegistry'
import {
  setRuntimeDurationDefaults,
  setRuntimeElementDurationOverrides,
} from '../studio/durationDefaults'
import { DEFAULT_STUDIO_SHORTCUTS } from '../studio/keyboardShortcuts'
import {
  CANONICAL_DURATION_DEFAULTS,
  type DurationDefaults,
  type ElementDurationOverrides,
} from '../studio/durationConstants'
import { GLYPH_GLOW_DEFAULT, GLYPH_SIZE_DEFAULT, clampGlyphScale } from '../studio/glyphs'
import { saveAthleteProfileById } from './athletePrefs'
import {
  loadCoachPrefsDocument,
  saveCoachPrefsDocument,
  type CoachPrefsDocument,
} from './coachPrefs'
import type { CoachSettingsPayload } from './coachSettingsTypes'
import { durationDefaults, elementDurationOverrides } from './durationPrefs'
import {
  glyphGlow,
  glyphOutlineSelection,
  glyphOverrides,
  glyphScale,
} from './glyphPrefs'
import { LAYOUT_GEOMETRY_RESET_EVENT, readPaneLayoutRaw, writePaneLayoutRaw } from './layoutPrefs'
import { PREFERENCE_REGISTRY } from './registry'
import { studioShortcuts } from './shortcutPrefs'

export type CoachLocalSectionId =
  | 'coachPrefs'
  | 'theme'
  | 'userThemes'
  | 'dockLayout'
  | 'paneLayout'
  | 'athleteProfile'

const DEFAULT_PANE_LAYOUT_JSON = JSON.stringify({
  athlete: { x: 16, y: 72, w: 280, h: 460 },
  builder: { x: 312, y: -217, w: 640, h: 108 },
  timeline: { x: 16, y: -1, w: -32, h: 232 },
  protocol: { x: -1, y: 64, w: 360, h: 480 },
})

function readPaneLayoutSnapshot(): PaneLayout {
  try {
    const raw = readPaneLayoutRaw()
    if (!raw) return JSON.parse(DEFAULT_PANE_LAYOUT_JSON) as PaneLayout
    return JSON.parse(raw) as PaneLayout
  } catch {
    return JSON.parse(DEFAULT_PANE_LAYOUT_JSON) as PaneLayout
  }
}

function hydrateCoachPrefsStores(doc: CoachPrefsDocument): void {
  const glyphs = migrateLegacyGlyphOverrides({ ...doc.glyphs })
  const scale = clampGlyphScale(doc.glyphScale ?? GLYPH_SIZE_DEFAULT)
  let outlineSelection: GlyphOutlineSelection = 'none'
  if (doc.glyphOutline) {
    outlineSelection = doc.glyphOutlineColor ?? GLYPH_OUTLINE_COLOR_DEFAULT
  }
  const glow = doc.glyphGlow ?? GLYPH_GLOW_DEFAULT
  setRuntimeGlyphOverrides(glyphs)
  glyphOverrides.set(glyphs)
  glyphScale.set(scale)
  glyphOutlineSelection.set(outlineSelection)
  glyphGlow.set(glow)

  const durations: DurationDefaults = { ...CANONICAL_DURATION_DEFAULTS, ...doc.durations }
  const elementDurations: ElementDurationOverrides = { ...doc.elementDurations }
  setRuntimeDurationDefaults(durations)
  setRuntimeElementDurationOverrides(elementDurations)
  durationDefaults.set(durations)
  elementDurationOverrides.set(elementDurations)

  const shortcuts = { ...DEFAULT_STUDIO_SHORTCUTS, ...doc.shortcuts }
  studioShortcuts.set(shortcuts)
}

function applyCoachPrefsSection(doc: CoachPrefsDocument): void {
  saveCoachPrefsDocument(doc)
  const studio = normalizeStudioConfig(doc.studio)
  setStudioConfig(studio)
  initUiScaleFromPrefs(studio.uiScale)
  hydrateCoachPrefsStores(doc)
}

function applyThemeSection(prefs: StudioThemePrefs): void {
  setStudioThemePrefs({ ...prefs })
}

function applyUserThemesSection(bundles: ThemeBundle[]): void {
  replaceUserThemes(bundles)
}

function applyDockLayoutSection(state: ReturnType<typeof loadDockLayout>): void {
  saveDockLayout(state)
}

function applyPaneLayoutSection(layout: PaneLayout): void {
  writePaneLayoutRaw(JSON.stringify(layout))
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(LAYOUT_GEOMETRY_RESET_EVENT))
  }
}

/**
 * Restores an exported athlete profile into the per-athlete-id dictionary only — never onto
 * whatever program happens to be open in this session. `athleteProfile` (in-memory) always
 * mirrors the *currently open* program's own `meta.athleteId` (see `athleteStore.ts`); a settings
 * import has no idea which program that is, or whether it's even this athlete's, so overwriting
 * it here would silently attach an unrelated athlete's data to whatever's on screen — the same
 * cross-program leak this whole session has been chasing. If a program actually linked to this
 * athleteId gets opened later, `athleteStore.ts`'s own program-subscribe resolves it normally.
 */
function applyAthleteProfileSection(profile: AthleteProfile | null): void {
  if (!profile) return
  const normalized = normalizeImportedAthleteProfile(profile)
  const withConsent =
    normalized.provenance?.consent?.status === 'granted' ? grantConsent(normalized) : normalized
  saveAthleteProfileById(withConsent)
}

/** Sections included in coach-settings export. */
export function coachLocalSectionIds(): readonly CoachLocalSectionId[] {
  return ['coachPrefs', 'theme', 'userThemes', 'dockLayout', 'paneLayout', 'athleteProfile']
}

/** Read live theme prefs (store when hydrated, else localStorage). */
export function readThemePrefsForExport(): StudioThemePrefs {
  try {
    const state = get(studioTheme)
    if (state?.prefs?.anchors) return structuredClone(state.prefs)
  } catch {
    /* store not ready */
  }
  return loadStudioThemePrefs()
}

export function collectCoachLocalSnapshot(): CoachSettingsPayload {
  return {
    coachPrefs: loadCoachPrefsDocument(DEFAULT_STUDIO_CONFIG),
    theme: readThemePrefsForExport(),
    userThemes: loadUserThemes(),
    dockLayout: loadDockLayout(),
    paneLayout: readPaneLayoutSnapshot(),
    athleteProfile: get(athleteProfile),
  }
}

export type ApplyCoachLocalOptions = {
  /** When set, only these sections are written (used in tests). Default: all. */
  sections?: readonly CoachLocalSectionId[]
}

export function applyCoachLocalSnapshot(
  payload: CoachSettingsPayload,
  options?: ApplyCoachLocalOptions,
): void {
  const sections = options?.sections ?? coachLocalSectionIds()
  const include = (id: CoachLocalSectionId) => sections.includes(id)

  if (include('coachPrefs')) applyCoachPrefsSection(payload.coachPrefs)
  if (include('theme')) applyThemeSection(payload.theme)
  if (include('userThemes')) applyUserThemesSection(payload.userThemes)
  if (include('dockLayout')) applyDockLayoutSection(payload.dockLayout)
  if (include('paneLayout')) applyPaneLayoutSection(payload.paneLayout)
  if (include('athleteProfile')) applyAthleteProfileSection(payload.athleteProfile)
}

export function collectCoachPrefsThemeSnapshot(): Pick<
  CoachSettingsPayload,
  'coachPrefs' | 'theme' | 'userThemes'
> {
  return {
    coachPrefs: loadCoachPrefsDocument(DEFAULT_STUDIO_CONFIG),
    theme: readThemePrefsForExport(),
    userThemes: loadUserThemes(),
  }
}

export function applyCoachPrefsThemeSnapshot(
  partial: Pick<CoachSettingsPayload, 'coachPrefs' | 'theme' | 'userThemes'>,
): void {
  applyCoachLocalSnapshot(
    {
      ...partial,
      dockLayout: defaultDockLayout(),
      paneLayout: readPaneLayoutSnapshot(),
      athleteProfile: null,
    },
    { sections: ['coachPrefs', 'theme', 'userThemes'] },
  )
}

/** Maps each coach-local registry id to its export section (drift guard). */
export const COACH_LOCAL_REGISTRY_SECTION: Readonly<Record<string, CoachLocalSectionId>> = {
  'studio.blockPathTimeOverlap': 'coachPrefs',
  'studio.showIceCoverageHeatmap': 'coachPrefs',
  'studio.autoPathOnPlacement': 'coachPrefs',
  'studio.placeAtDanglingPathTip': 'coachPrefs',
  'studio.freehandPathDrawDefault': 'coachPrefs',
  'studio.autoSavePaths': 'coachPrefs',
  'studio.autoRefitPathGlide': 'coachPrefs',
  'studio.rippleTimelineMoves': 'coachPrefs',
  'studio.shortcuts': 'coachPrefs',
  'studio.snapToBeat': 'coachPrefs',
  'studio.showBeatGrid': 'coachPrefs',
  'studio.showTimelineChapters': 'coachPrefs',
  'studio.showTimelineNotes': 'coachPrefs',
  'studio.minimizeMusicLane': 'coachPrefs',
  'studio.uiScale': 'coachPrefs',
  'studio.paneLayoutMode': 'coachPrefs',
  'studio.floatPanesManual': 'coachPrefs',
  'studio.dockPanesManual': 'coachPrefs',
  'studio.dockLayout': 'dockLayout',
  'studio.paneLayout': 'paneLayout',
  'studio.theme': 'theme',
  'appearance.userThemes': 'userThemes',
  'compliance.overlayTemplates': 'coachPrefs',
  'athlete.planning': 'athleteProfile',
  'athlete.profile': 'athleteProfile',
  'studio.durationDefaults': 'coachPrefs',
  'studio.elementDurationOverrides': 'coachPrefs',
  'studio.glyphPrefs': 'coachPrefs',
}

export function assertCoachLocalRegistryCoverage(): void {
  const coachLocal = PREFERENCE_REGISTRY.filter((p) => p.scope === 'coach-local')
  const missing = coachLocal.filter((p) => !COACH_LOCAL_REGISTRY_SECTION[p.id])
  if (missing.length) {
    throw new Error(
      `coach-local registry ids missing export section mapping: ${missing.map((p) => p.id).join(', ')}`,
    )
  }
}
