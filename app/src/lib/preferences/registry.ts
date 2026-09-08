/** Declarative catalog of coach-facing preferences (WP-B). */

import type { PreferenceDef } from './types'

export const PREFERENCE_REGISTRY: readonly PreferenceDef[] = [
  {
    id: 'studio.blockPathTimeOverlap',
    scope: 'coach-local',
    section: 'studio',
    label: 'Block moves into path glide time',
  },
  {
    id: 'studio.showIceCoverageHeatmap',
    scope: 'coach-local',
    section: 'studio',
    label: 'Show coverage heatmap on rink',
  },
  {
    id: 'studio.autoPathOnPlacement',
    scope: 'coach-local',
    section: 'studio',
    label: 'Auto-connect paths when staging',
  },
  {
    id: 'studio.placeAtDanglingPathTip',
    scope: 'coach-local',
    section: 'studio',
    label: "Place new elements at a drawn path's dangling tip",
  },
  {
    id: 'studio.freehandPathDrawDefault',
    scope: 'coach-local',
    section: 'studio',
    label: 'Draw paths freehand by default',
  },
  {
    id: 'studio.autoSavePaths',
    scope: 'coach-local',
    section: 'studio',
    label: 'Save paths when leaving draw mode',
  },
  {
    id: 'studio.autoRefitPathGlide',
    scope: 'coach-local',
    section: 'studio',
    label: 'Make room for path glide time',
  },
  {
    id: 'studio.rippleTimelineMoves',
    scope: 'coach-local',
    section: 'studio',
    label: 'Always ripple timeline moves',
  },
  {
    id: 'studio.shortcuts',
    scope: 'coach-local',
    section: 'studio',
    label: 'Keyboard shortcuts',
  },
  {
    id: 'studio.snapToBeat',
    scope: 'coach-local',
    section: 'timeline',
    label: 'Snap placement to beat grid',
  },
  {
    id: 'studio.showBeatGrid',
    scope: 'coach-local',
    section: 'timeline',
    label: 'Show beat grid on timeline',
  },
  {
    id: 'studio.showTimelineChapters',
    scope: 'coach-local',
    section: 'timeline',
    label: 'Show Chapters lane',
  },
  {
    id: 'studio.showTimelineNotes',
    scope: 'coach-local',
    section: 'timeline',
    label: 'Show Notes lane',
  },
  {
    id: 'studio.minimizeMusicLane',
    scope: 'coach-local',
    section: 'timeline',
    label: 'Minimize music lane',
  },
  {
    id: 'studio.uiScale',
    scope: 'coach-local',
    section: 'studio',
    label: 'Interface size (Default / Large)',
  },
  {
    id: 'studio.paneLayoutMode',
    scope: 'coach-local',
    section: 'layout',
    label: 'Pane layout mode',
  },
  {
    id: 'studio.floatPanesManual',
    scope: 'coach-local',
    section: 'layout',
    label: 'Float panes manual override',
  },
  {
    id: 'studio.dockPanesManual',
    scope: 'coach-local',
    section: 'layout',
    label: 'Dock panes manual override',
  },
  {
    id: 'studio.dockLayout',
    scope: 'coach-local',
    section: 'layout',
    label: 'Dock split ratios and minimized panes',
  },
  {
    id: 'studio.paneLayout',
    scope: 'coach-local',
    section: 'layout',
    label: 'Floating pane positions',
  },
  {
    id: 'studio.theme',
    scope: 'coach-local',
    section: 'appearance',
    label: 'Theme anchors and material',
  },
  {
    id: 'appearance.userThemes',
    scope: 'coach-local',
    section: 'appearance',
    label: 'Saved appearance bundles',
  },
  {
    id: 'compliance.overlayTemplates',
    scope: 'coach-local',
    section: 'studio',
    label: 'Custom compliance profile templates',
  },
  {
    id: 'athlete.planning',
    scope: 'coach-local',
    section: 'athlete',
    label: 'Athlete planning defaults',
  },
  {
    id: 'athlete.profile',
    scope: 'coach-local',
    section: 'athlete',
    label: 'Athlete profile and roster (localStorage)',
  },
  {
    id: 'studio.durationDefaults',
    scope: 'coach-local',
    section: 'timeline',
    label: 'Default clip durations for new placements',
  },
  {
    id: 'studio.elementDurationOverrides',
    scope: 'coach-local',
    section: 'timeline',
    label: 'Per-element default clip durations',
  },
  {
    id: 'studio.glyphPrefs',
    scope: 'coach-local',
    section: 'glyphs',
    label: 'Rink marker shapes and colors per element type',
  },
  {
    id: 'document.designInputs.speedMps',
    scope: 'document',
    section: 'athlete',
    label: 'Design glide speed on program',
  },
  {
    id: 'identity.installId',
    scope: 'identity',
    section: 'athlete',
    label: 'Local install id',
  },
  {
    id: 'identity.consentLog',
    scope: 'identity',
    section: 'athlete',
    label: 'Consent attestation log',
  },
] as const

export function preferenceIds(): string[] {
  return PREFERENCE_REGISTRY.map((p) => p.id)
}

export function preferencesInSection(section: PreferenceDef['section']): PreferenceDef[] {
  return PREFERENCE_REGISTRY.filter((p) => p.section === section)
}
