/** Material token compositor — prefs + chroma context → CSS vars. */

import type { Material } from './material'
import {
  OVERLAY_BG_OPACITY_ADD,
  OVERLAY_BG_OPACITY_DROPDOWN_ADD,
  OVERLAY_BG_OPACITY_MULTIPLIER,
  OVERLAY_BG_READABILITY_FLOOR,
  OVERLAY_RADIUS_RATIO,
} from './material'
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
import { CHROME_BLUR_FACTOR, OVERLAY_BLUR_MIN_PX } from './emitMaterialTokensConstants'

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

function parseRgbaAlpha(rgba: string): number {
  const m = /^rgba\(\s*[\d.]+\s*,\s*[\d.]+\s*,\s*[\d.]+\s*,\s*([\d.]+)\s*\)$/.exec(rgba.trim())
  return m ? parseFloat(m[1]) : 0
}

function withRgbaAlpha(rgba: string, alpha: number): string {
  const m = /^rgba\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*[\d.]+\s*\)$/.exec(rgba.trim())
  if (!m) return rgba
  const a = Math.round(alpha * 1000) / 1000
  return `rgba(${m[1]}, ${m[2]}, ${m[3]}, ${a})`
}

/** Overlays sit on busy surfaces — slightly more opaque than pane glass. */
function deriveOverlayBg(glass: ThemeGlass, extraAdd = 0): string {
  const paneA = parseRgbaAlpha(glass.bg)
  const headerA = parseRgbaAlpha(glass.bgHeader)
  const base = Math.max(paneA, headerA)
  const readableLift = Math.max(0, OVERLAY_BG_READABILITY_FLOOR - base)
  const boosted = Math.min(
    1,
    base * OVERLAY_BG_OPACITY_MULTIPLIER + OVERLAY_BG_OPACITY_ADD + readableLift + extraAdd,
  )
  return withRgbaAlpha(glass.bgHeader || glass.bg, boosted)
}

export function composeMaterialTokens(input: ComposeMaterialInput): Record<string, string> {
  const { material, glass, chroma } = input
  const strategy = strategyFor(material)

  const paneRadius = `${material.radius.window}px`
  const overlayRadiusPx = Math.round(material.radius.window * OVERLAY_RADIUS_RATIO)
  const overlayRadius = `${overlayRadiusPx}px`
  const controlRadius = `${material.radius.control}px`
  const chromeBlur = `calc(${material.blur}px * ${CHROME_BLUR_FACTOR})`
  const overlayBlurPx = Math.max(OVERLAY_BLUR_MIN_PX, material.blur)
  const overlayBlur = `${overlayBlurPx}px`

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
    const liquidGlassBody = material.gradient.kind === 'liquidGlass' && tier === 'paneBody'
    const glassBody = metalBody || liquidGlassBody
    const specMult =
      glassBody && mult.specularPeak <= 0
        ? mult.sheenPeak * (liquidGlassBody ? 0.65 : 1)
        : mult.specularPeak
    const rimMult =
      glassBody && mult.rimPeak <= 0 ? mult.sheenPeak * (liquidGlassBody ? 0.85 : 0.9) : mult.rimPeak

    tierSpecular[tier] =
      (passes.includes('specular') || glassBody) && specMult > 0
        ? deriveSpecular(material, tier, chroma.accentRgb, specMult) ?? noneStack()
        : noneStack()

    tierRim[tier] =
      (passes.includes('rim') || glassBody) && rimMult > 0
        ? deriveRim(material, tier, chroma.accentRgb, rimMult) ?? noneStack()
        : noneStack()
  }

  const tokens: Record<string, string> = {
    '--material-pane-radius': paneRadius,
    '--material-overlay-radius': overlayRadius,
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

    '--material-overlay-bg': deriveOverlayBg(glass),
    '--material-overlay-bg-strong': deriveOverlayBg(glass, OVERLAY_BG_OPACITY_DROPDOWN_ADD),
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

  if (material.gradient.kind === 'liquidGlass') {
    const insetTop = Math.min(0.42, material.highlight * 0.9 + 0.06).toFixed(3)
    const insetBottom = Math.min(0.35, material.edge * 0.75 + 0.04).toFixed(3)
    tokens['--material-pane-inset-highlight'] =
      `inset 0 1px 0 rgba(255,255,255,${insetTop}), inset 0 -1px 0 rgba(0,0,0,${insetBottom})`
  } else {
    tokens['--material-pane-inset-highlight'] = 'none'
  }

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
