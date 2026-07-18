/** Glide-speed presets for path-length → time estimates (between-element skating). */

import { DEFAULT_GLIDE_SPEED_MPS } from './pathMetrics'
import type { AthleteProfile } from '../types-athlete'
import { AGE_GROUP_OPTIONS } from '../types-athlete'

/** Typical sustained glide speed by competitive age group (m/s). */
export const GLIDE_SPEED_BY_AGE_GROUP: Record<(typeof AGE_GROUP_OPTIONS)[number], number> = {
  grassroots: 3.0,
  juvenile: 3.5,
  'pre-novice': 4.0,
  novice: 4.3,
  intermediate: 4.7,
  junior: 5.0,
  senior: 5.5,
}

export type GlideSpeedPreset = 'auto' | 'custom' | (typeof AGE_GROUP_OPTIONS)[number]

export function glideSpeedLabel(mps: number): string {
  return `${mps.toFixed(1)} m/s`
}

export function presetGlideSpeedMps(preset: Exclude<GlideSpeedPreset, 'auto' | 'custom'>): number {
  return GLIDE_SPEED_BY_AGE_GROUP[preset]
}

/** Resolve glide speed from athlete planning + age group. */
export function resolveGlideSpeedMps(profile: AthleteProfile | null): number {
  const planning = profile?.planning
  if (planning?.glideSpeedPreset === 'custom') {
    const custom = planning.glideSpeedMps
    if (custom != null && custom > 0) return custom
  }
  if (
    planning?.glideSpeedPreset &&
    planning.glideSpeedPreset !== 'auto' &&
    planning.glideSpeedPreset !== 'custom'
  ) {
    return GLIDE_SPEED_BY_AGE_GROUP[planning.glideSpeedPreset] ?? DEFAULT_GLIDE_SPEED_MPS
  }
  if (profile?.ageGroup && profile.ageGroup in GLIDE_SPEED_BY_AGE_GROUP) {
    return GLIDE_SPEED_BY_AGE_GROUP[profile.ageGroup as keyof typeof GLIDE_SPEED_BY_AGE_GROUP]
  }
  return DEFAULT_GLIDE_SPEED_MPS
}

export function autoGlideSpeedHint(profile: AthleteProfile | null): string {
  const mps = resolveGlideSpeedMps(profile)
  const group = profile?.ageGroup
  if (group && profile?.planning?.glideSpeedPreset !== 'custom') {
    const preset = profile.planning?.glideSpeedPreset
    if (preset && preset !== 'auto') {
      return `${preset} · ${glideSpeedLabel(mps)}`
    }
    return `from ${group} · ${glideSpeedLabel(mps)}`
  }
  return glideSpeedLabel(mps)
}
