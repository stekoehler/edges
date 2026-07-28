/** Rink line presets and optional hockey overlay geometry (60 × 30 m, center origin). */

import { BLUE_LINE_OFFSET_M } from './sheet-geometry'

export type RinkLinePreset = 'isu_quarter' | 'iihf' | 'nhl_scaled'

export const RINK_LINE_PRESETS: readonly RinkLinePreset[] = [
  'isu_quarter',
  'iihf',
  'nhl_scaled',
] as const

export const FACE_OFF_DOT_RADIUS_M = 0.15

export interface RinkMarkingsPreset {
  blueLineOffsetM: number
  goalLineOffsetM: number | null
  centerCircleRadiusM: number | null
  endZoneCircleRadiusM: number | null
  endZoneCircleCenters: readonly { x: number; y: number }[]
}

const PRESETS: Record<RinkLinePreset, RinkMarkingsPreset> = {
  isu_quarter: {
    blueLineOffsetM: BLUE_LINE_OFFSET_M,
    goalLineOffsetM: null,
    centerCircleRadiusM: null,
    endZoneCircleRadiusM: null,
    endZoneCircleCenters: [],
  },
  iihf: {
    blueLineOffsetM: 6,
    goalLineOffsetM: 26,
    centerCircleRadiusM: 3,
    endZoneCircleRadiusM: 3,
    endZoneCircleCenters: [
      { x: 20, y: 8 },
      { x: 20, y: -8 },
      { x: -20, y: 8 },
      { x: -20, y: -8 },
    ],
  },
  nhl_scaled: {
    blueLineOffsetM: 7.5,
    goalLineOffsetM: 26.7,
    centerCircleRadiusM: 4.5,
    endZoneCircleRadiusM: 4.5,
    endZoneCircleCenters: [
      { x: 20.1, y: 8.25 },
      { x: 20.1, y: -8.25 },
      { x: -20.1, y: 8.25 },
      { x: -20.1, y: -8.25 },
    ],
  },
}

export interface RinkMarkingsResolved {
  preset: RinkLinePreset
  blueLineOffsetM: number
  showHockeyOverlay: boolean
  goalLineOffsetM: number | null
  centerCircleRadiusM: number | null
  endZoneCircleRadiusM: number | null
  endZoneCircleCenters: readonly { x: number; y: number }[]
  faceOffDotRadiusM: number
}

export function hockeyMarkersAvailable(preset: RinkLinePreset): boolean {
  return preset !== 'isu_quarter'
}

export function normalizeRinkPrefs(
  preset: RinkLinePreset,
  showHockeyMarkers: boolean,
): { preset: RinkLinePreset; showHockeyMarkers: boolean } {
  if (!hockeyMarkersAvailable(preset) && showHockeyMarkers) {
    return { preset, showHockeyMarkers: false }
  }
  return { preset, showHockeyMarkers }
}

export function resolveRinkMarkings(
  preset: RinkLinePreset = 'isu_quarter',
  showHockeyMarkers = false,
): RinkMarkingsResolved {
  const normalized = normalizeRinkPrefs(preset, showHockeyMarkers)
  const p = PRESETS[normalized.preset]
  const showHockeyOverlay =
    normalized.showHockeyMarkers && hockeyMarkersAvailable(normalized.preset)
  return {
    preset: normalized.preset,
    blueLineOffsetM: p.blueLineOffsetM,
    showHockeyOverlay,
    goalLineOffsetM: showHockeyOverlay ? p.goalLineOffsetM : null,
    centerCircleRadiusM: showHockeyOverlay ? p.centerCircleRadiusM : null,
    endZoneCircleRadiusM: showHockeyOverlay ? p.endZoneCircleRadiusM : null,
    endZoneCircleCenters: showHockeyOverlay ? p.endZoneCircleCenters : [],
    faceOffDotRadiusM: FACE_OFF_DOT_RADIUS_M,
  }
}

export function rinkLinePresetLabel(preset: RinkLinePreset): string {
  switch (preset) {
    case 'isu_quarter':
      return 'ISU quarter (±15 m)'
    case 'iihf':
      return 'IIHF hockey (±6 m)'
    case 'nhl_scaled':
      return 'NHL scaled (±7.5 m)'
  }
}

export function isRinkLinePreset(value: unknown): value is RinkLinePreset {
  return typeof value === 'string' && (RINK_LINE_PRESETS as readonly string[]).includes(value)
}
