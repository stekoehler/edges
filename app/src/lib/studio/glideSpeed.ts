/** Glide-speed presets — delegates to three-axis ageGroupResolver. */

import { resolveGlideSpeedMps as resolveFromAxes } from './ageGroupResolver'
import { DEFAULT_GLIDE_SPEED_MPS } from './pathMetrics'
import type { AthleteProfile } from '../types-athlete'
import { AGE_GROUP_OPTIONS, type AgeGroup } from '../types-athlete'

export { listLevelsForJurisdiction } from './ageGroupResolver'

export type GlideSpeedPreset = 'auto' | 'custom' | AgeGroup

/** Legacy dropdown speeds — derived from catalogues via ageGroup fallback. */
export const GLIDE_SPEED_BY_AGE_GROUP = Object.fromEntries(
  AGE_GROUP_OPTIONS.map((g) => [
    g,
    resolveFromAxes({
      athleteId: 'preset',
      label: g,
      discipline: 'singles',
      ageGroup: g,
      roster: { jumps: [], spins: [], steps: [] },
    }),
  ]),
) as Record<AgeGroup, number>

export function glideSpeedLabel(mps: number): string {
  return `${mps.toFixed(1)} m/s`
}

export function presetGlideSpeedMps(preset: Exclude<GlideSpeedPreset, 'auto' | 'custom'>): number {
  return GLIDE_SPEED_BY_AGE_GROUP[preset]
}

/** Resolve glide speed from athlete planning + three-axis level. */
export function resolveGlideSpeedMps(profile: AthleteProfile | null): number {
  const mps = resolveFromAxes(profile)
  return mps > 0 ? mps : DEFAULT_GLIDE_SPEED_MPS
}

export function autoGlideSpeedHint(profile: AthleteProfile | null): string {
  const mps = resolveGlideSpeedMps(profile)
  const group = profile?.ageGroup
  if (profile?.planning?.glideSpeedPreset === 'custom') {
    return glideSpeedLabel(mps)
  }
  if (profile?.domesticLevel || profile?.isuCategory) {
    const label = profile.isuCategory ?? profile.domesticLevel
    return `${label} · ${glideSpeedLabel(mps)}`
  }
  if (group) {
    const preset = profile?.planning?.glideSpeedPreset
    if (preset && preset !== 'auto') {
      return `${preset} · ${glideSpeedLabel(mps)}`
    }
    return `from ${group} · ${glideSpeedLabel(mps)}`
  }
  return glideSpeedLabel(mps)
}
