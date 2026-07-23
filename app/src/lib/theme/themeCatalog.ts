/** Theme catalog tiers — coach vs dev vs archived preset pools. */

import type { ThemeMode } from './types'
import { THEME_PRESETS, type ThemeCatalogTier, type ThemePreset } from './themePresets'

export type { ThemeCatalogTier }

export function presetSupportsMode(preset: ThemePreset, mode: ThemeMode): boolean {
  return preset.modes.includes(mode)
}

export function presetsForTier(tier: ThemeCatalogTier, mode?: ThemeMode): ThemePreset[] {
  return THEME_PRESETS.filter(
    (p) => p.tier === tier && (mode == null || presetSupportsMode(p, mode)),
  )
}

function sortThemePresets(presets: ThemePreset[]): ThemePreset[] {
  return [...presets].sort((a, b) => {
    if (a.id === 'ice') return -1
    if (b.id === 'ice') return 1
    return a.label.localeCompare(b.label, undefined, { sensitivity: 'base' })
  })
}

/** Coach Appearance — shipping presets available in the active mode. */
export function coachThemePresets(mode: ThemeMode): ThemePreset[] {
  return sortThemePresets(presetsForTier('shipping', mode))
}

/** Theme developer panel — WIP presets (mode-filtered). */
export function devWipPresets(mode: ThemeMode): ThemePreset[] {
  return sortThemePresets(presetsForTier('wip', mode))
}

export function isCoachApplicable(preset: ThemePreset): boolean {
  return preset.tier === 'shipping'
}

/** Dev panel — archived presets for material comparison (not coach UI). */
export function devArchivedPresets(mode: ThemeMode): ThemePreset[] {
  return sortThemePresets(presetsForTier('archived', mode))
}

export function shouldClearPresetIdOnLoad(presetId: string): boolean {
  const preset = THEME_PRESETS.find((p) => p.id === presetId)
  return preset != null && (preset.tier === 'archived' || preset.tier === 'wip')
}
