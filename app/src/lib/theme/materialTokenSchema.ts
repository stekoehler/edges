/** Material CSS token schema v2 — sole source of token names. */

import type { MaterialTier } from './materialTiers'
import { MATERIAL_TIERS } from './materialTiers'

export const MATERIAL_TOKEN_SCHEMA = 2

const LAYER_SUFFIXES = ['sheen', 'specular', 'rim'] as const
export type MaterialLayerSuffix = (typeof LAYER_SUFFIXES)[number]

export function tierToken(tier: MaterialTier, layer: MaterialLayerSuffix): string {
  return `--material-${tier}-${layer}`
}

export function allTierLayerTokens(): string[] {
  const keys: string[] = []
  for (const tier of MATERIAL_TIERS) {
    for (const layer of LAYER_SUFFIXES) {
      keys.push(tierToken(tier, layer))
    }
  }
  return keys.sort()
}

export const MATERIAL_GLOBAL_TOKENS = [
  '--material-pane-radius',
  '--material-overlay-radius',
  '--material-control-radius',
  '--material-chrome-bg',
  '--material-chrome-blur',
  '--material-chrome-saturation',
  '--material-chrome-border',
  '--material-pane-bg',
  '--material-pane-header-bg',
  '--material-pane-border',
  '--material-pane-edge',
  '--material-pane-highlight',
  '--material-pane-inset-highlight',
  '--material-pane-exterior-rim',
  '--material-pane-exterior-rim-docked',
  '--material-pane-edge-curve',
  '--material-pane-edge-curve-docked',
  '--material-pane-lens-wash',
  '--material-pane-lens-curve',
  '--material-pane-lens-blend',
  '--material-pane-lens-opacity',
  '--material-pane-prism-ring',
  '--material-pane-bevel-shade',
  '--material-data-plane-bg',
  '--material-pane-header-bg-image',
  '--material-pane-header-mask',
  '--material-pane-header-backdrop',
  '--material-pane-header-backdrop-docked',
  '--material-pane-backdrop-docked',
  '--material-chrome-inset-divider',
  '--material-chrome-nested-sheen-scale',
  '--material-paneHeader-docked-sheen-scale',
  '--material-paneHeader-docked-lighting-opacity',
  '--material-pane-header-divider',
  '--material-pane-blur',
  '--material-pane-saturation',
  '--material-pane-shadow',
  '--material-pane-header-blur',
  '--material-overlay-bg',
  '--material-overlay-bg-strong',
  '--material-overlay-blur',
  '--material-overlay-saturation',
  '--material-overlay-border',
  '--material-control-bg',
  '--material-rink-field-bg',
  '--material-grain-opacity',
  '--material-grain-image',
  '--material-sweep-angle',
  '--material-ambient-phase',
  '--material-hue-shift',
  '--material-pointer-x',
  '--material-pointer-y',
] as const

/** v1 compat — emit from v2 tier sheen; do not consume in new CSS. */
export const LEGACY_MATERIAL_TOKENS = {
  paneGradient: '--material-pane-gradient',
  accentGradient: '--material-accent-gradient',
} as const

export const LEGACY_TOKEN_MAP: Record<string, string> = {
  [LEGACY_MATERIAL_TOKENS.paneGradient]: 'paneBody',
  [LEGACY_MATERIAL_TOKENS.accentGradient]: 'accent',
}

export function expectedSchemaTokenKeys(): string[] {
  return [...allTierLayerTokens(), ...MATERIAL_GLOBAL_TOKENS, ...Object.values(LEGACY_MATERIAL_TOKENS)].sort()
}
