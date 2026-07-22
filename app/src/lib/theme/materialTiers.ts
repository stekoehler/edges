/** Material rendering tiers — stable axis distinct from MaterialClass. */

import type { MaterialClass } from './material'
import type { ThemeMode } from './types'

export type MaterialTier = 'chrome' | 'paneHeader' | 'paneBody' | 'accent' | 'overlay' | 'plain'

export type LayerPass = 'sheen' | 'specular' | 'rim' | 'grain'

export const MATERIAL_TIERS: MaterialTier[] = [
  'chrome',
  'paneHeader',
  'paneBody',
  'accent',
  'overlay',
]

export const SHELL_CLASS_BY_TIER: Record<Exclude<MaterialTier, 'plain'>, string> = {
  chrome: 'material-shell-chrome',
  paneHeader: 'material-shell-pane-header',
  paneBody: 'material-shell-pane-body',
  accent: 'material-shell-accent',
  overlay: 'material-shell-overlay',
}

export interface TierModeMultipliers {
  sheenPeak: number
  specularPeak: number
  rimPeak: number
}

export const TIER_MODE_PROFILE: Record<
  ThemeMode,
  Record<MaterialTier, TierModeMultipliers>
> = {
  light: {
    chrome: { sheenPeak: 1, specularPeak: 0.85, rimPeak: 0.75 },
    paneHeader: { sheenPeak: 1, specularPeak: 0.9, rimPeak: 0.8 },
    paneBody: { sheenPeak: 0.55, specularPeak: 0, rimPeak: 0 },
    accent: { sheenPeak: 1, specularPeak: 0, rimPeak: 0 },
    overlay: { sheenPeak: 0.75, specularPeak: 0.5, rimPeak: 0.45 },
    plain: { sheenPeak: 0, specularPeak: 0, rimPeak: 0 },
  },
  dark: {
    chrome: { sheenPeak: 1.25, specularPeak: 1.15, rimPeak: 1.1 },
    paneHeader: { sheenPeak: 1.2, specularPeak: 1.1, rimPeak: 1.05 },
    paneBody: { sheenPeak: 0.7, specularPeak: 0, rimPeak: 0 },
    accent: { sheenPeak: 1.15, specularPeak: 0, rimPeak: 0 },
    overlay: { sheenPeak: 0.95, specularPeak: 0.65, rimPeak: 0.6 },
    plain: { sheenPeak: 0, specularPeak: 0, rimPeak: 0 },
  },
}

export function classToTier(cls: MaterialClass): MaterialTier | null {
  switch (cls) {
    case 'chrome':
      return 'chrome'
    case 'paneHeader':
      return 'paneHeader'
    case 'pane':
    case 'control':
      return 'paneBody'
    case 'accent':
      return 'accent'
    case 'overlay':
      return 'overlay'
    case 'rinkField':
    case 'data':
      return 'plain'
    default:
      return null
  }
}

export function tierPasses(tier: MaterialTier): LayerPass[] {
  switch (tier) {
    case 'chrome':
      return ['sheen', 'specular', 'rim', 'grain']
    case 'paneHeader':
      return ['sheen', 'specular', 'rim']
    case 'paneBody':
      return ['sheen']
    case 'accent':
      return ['sheen']
    case 'overlay':
      return ['sheen', 'specular', 'rim']
    case 'plain':
      return []
  }
}

export function isTierEnabled(
  tier: MaterialTier,
  enabledOn: MaterialClass[],
): boolean {
  if (tier === 'plain') return false
  return enabledOn.some((cls) => classToTier(cls) === tier)
}

export function tierModeMultipliers(
  mode: ThemeMode,
  tier: MaterialTier,
): TierModeMultipliers {
  return TIER_MODE_PROFILE[mode][tier]
}
