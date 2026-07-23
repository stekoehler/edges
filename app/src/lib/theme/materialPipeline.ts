/** Material token compositor — prefs + chroma context → CSS vars. */

import type { Material } from './material'
import type { ThemeGlass, ThemeMode } from './types'
import { grainOpacity, grainSvgDataUri } from './grain'
import {
  deriveRim,
  deriveSpecular,
  strategyFor,
  type ChromaContext,
} from './gradientStrategies'
import {
  isTierEnabled,
  MATERIAL_TIERS,
  tierModeMultipliers,
  tierPasses,
  type MaterialTier,
} from './materialTiers'
import {
  LEGACY_MATERIAL_TOKENS,
  tierToken,
} from './materialTokenSchema'
import { CHROME_BLUR_FACTOR, OVERLAY_BLUR_FACTOR } from './emitMaterialTokensConstants'

export interface ComposeMaterialInput {
  material: Material
  glass: ThemeGlass
  chroma: ChromaContext
}

function noneStack(): string {
  return 'none'
}

function scaleSheen(stack: string | null, peak: number): string | null {
  if (!stack || peak === 1) return stack
  if (peak <= 0) return null
  return stack
}

export function composeMaterialTokens(input: ComposeMaterialInput): Record<string, string> {
  const { material, glass, chroma } = input
  const strategy = strategyFor(material)

  const paneRadius = `${material.radius.window}px`
  const controlRadius = `${material.radius.control}px`
  const chromeBlur = `calc(${material.blur}px * ${CHROME_BLUR_FACTOR})`
  const overlayBlur = `calc(${material.blur}px * ${OVERLAY_BLUR_FACTOR})`

  const grainImage = material.grain.strength > 0 ? grainSvgDataUri(2) : 'none'
  const grainOp = grainOpacity(material.grain.strength)

  const tierSheen: Partial<Record<MaterialTier, string>> = {}
  const tierSpecular: Partial<Record<MaterialTier, string>> = {}
  const tierRim: Partial<Record<MaterialTier, string>> = {}

  for (const tier of MATERIAL_TIERS) {
    if (!isTierEnabled(tier, material.enabledOn)) {
      tierSheen[tier] = noneStack()
      tierSpecular[tier] = noneStack()
      tierRim[tier] = noneStack()
      continue
    }
    const mult = tierModeMultipliers(chroma.mode, tier)
    const passes = tierPasses(tier)

    let sheen: string | null = null
    if (tier === 'accent') {
      sheen = strategy.deriveAccentSheen(material, chroma)
    } else {
      sheen = strategy.deriveSheen(material, tier, chroma)
    }
    tierSheen[tier] = scaleSheen(sheen, mult.sheenPeak) ?? noneStack()

    const metalBody = material.gradient.kind === 'metalSweep' && tier === 'paneBody'
    const specMult =
      metalBody && mult.specularPeak <= 0 ? mult.sheenPeak : mult.specularPeak
    const rimMult = metalBody && mult.rimPeak <= 0 ? mult.sheenPeak * 0.9 : mult.rimPeak

    tierSpecular[tier] =
      (passes.includes('specular') || metalBody) && specMult > 0
        ? deriveSpecular(material, tier, chroma.accentRgb, specMult) ?? noneStack()
        : noneStack()

    tierRim[tier] =
      (passes.includes('rim') || metalBody) && rimMult > 0
        ? deriveRim(material, tier, chroma.accentRgb, rimMult) ?? noneStack()
        : noneStack()
  }

  const tokens: Record<string, string> = {
    '--material-pane-radius': paneRadius,
    '--material-overlay-radius': paneRadius,
    '--material-control-radius': controlRadius,
    '--control-radius': controlRadius,

    '--material-chrome-bg': glass.veil,
    '--material-chrome-blur': chromeBlur,
    '--material-chrome-saturation': String(material.saturation),
    '--material-chrome-border': glass.border,

    '--material-pane-bg': glass.bg,
    '--material-pane-header-bg': glass.bgHeader,
    '--material-pane-border': glass.border,
    '--material-pane-edge': glass.edge,
    '--material-pane-highlight': glass.highlight,
    '--material-pane-blur': `${material.blur}px`,
    '--material-pane-saturation': String(material.saturation),
    '--material-pane-shadow': 'var(--shadow-ink-pane)',

    '--material-pane-header-blur': `${material.blur}px`,

    '--material-overlay-bg': glass.bg,
    '--material-overlay-blur': overlayBlur,
    '--material-overlay-saturation': String(material.saturation),
    '--material-overlay-border': glass.border,

    '--material-control-bg': glass.faint,

    '--material-rink-field-bg': 'transparent',

    '--material-grain-opacity': String(grainOp),
    '--material-grain-image': grainImage,

    '--material-sweep-angle': '135deg',
    '--material-ambient-phase': '0deg',
    '--material-hue-shift': '0deg',
    '--material-pointer-x': '0.5',
    '--material-pointer-y': '0.5',
  }

  for (const tier of MATERIAL_TIERS) {
    tokens[tierToken(tier, 'sheen')] = tierSheen[tier] ?? noneStack()
    tokens[tierToken(tier, 'specular')] = tierSpecular[tier] ?? noneStack()
    tokens[tierToken(tier, 'rim')] = tierRim[tier] ?? noneStack()
    const blend = strategy.sheenBlendMode?.(material, tier, chroma) ?? 'soft-light'
    if (tier !== 'accent' && tier !== 'plain') {
      tokens[`--material-${tier}-sheen-blend`] = blend
      if (material.gradient.kind === 'metalSweep') {
        const headerTier = tier === 'chrome' || tier === 'paneHeader'
        tokens[`--material-${tier}-sheen-opacity`] = headerTier
          ? chroma.mode === 'dark'
            ? '0.62'
            : '0.52'
          : '0.88'
      }
    }
  }

  const tracksHeaderGlint =
    material.pointer.influence > 0 &&
    material.pointer.axis === 'position' &&
    (material.gradient.kind === 'metalSweep' || material.gradient.kind === 'iridescent')
  const glintAlpha =
    (0.07 * (chroma.mode === 'dark' ? 1.1 : 0.85)).toFixed(3)
  tokens['--material-header-glint-alpha'] = tracksHeaderGlint ? glintAlpha : '0'
  tokens['--material-header-glint-y'] = '6%'

  const metalNoFrost = material.gradient.kind === 'metalSweep' && material.blur <= 0
  tokens['--material-pane-backdrop'] = metalNoFrost
    ? 'none'
    : 'blur(var(--glass-blur)) saturate(var(--glass-saturation))'

  const paneBodySheen = tierSheen.paneBody ?? noneStack()
  const chromeSheen = tierSheen.chrome ?? noneStack()
  const paneLegacy =
    paneBodySheen !== noneStack()
      ? paneBodySheen
      : chromeSheen !== noneStack()
        ? chromeSheen
        : noneStack()

  tokens[LEGACY_MATERIAL_TOKENS.paneGradient] = paneLegacy
  tokens[LEGACY_MATERIAL_TOKENS.accentGradient] = tierSheen.accent ?? noneStack()

  tokens['--glass-bg'] = glass.bg
  tokens['--glass-bg-header'] = glass.bgHeader
  tokens['--glass-border'] = glass.border
  tokens['--glass-edge'] = glass.edge
  tokens['--glass-highlight'] = glass.highlight
  tokens['--glass-blur'] = `${material.blur}px`
  tokens['--glass-saturation'] = String(material.saturation)

  return tokens
}

export function emitMaterialTokens(
  material: Material,
  glass: ThemeGlass,
  accentRgb: string,
  mode: ThemeMode = 'light',
): Record<string, string> {
  return composeMaterialTokens({
    material,
    glass,
    chroma: { mode, accentRgb },
  })
}
