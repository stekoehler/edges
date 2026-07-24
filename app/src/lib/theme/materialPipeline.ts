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

/** Flush dock grid — hairline only; no glow/aura (reads as halos at interior joints). */
function deriveLiquidGlassExteriorRimDocked(material: Material): string {
  const hairline = Math.min(0.1, 0.028 + material.edgeRim.strength * 0.065).toFixed(3)
  return `0 0 0 0.5px rgba(255,255,255,${hairline})`
}

/** Exterior rim strokes only — outer halo is opt-in via glowStrength, not edgeRim. */
function deriveLiquidGlassExteriorRim(material: Material, mode: ThemeMode): string {
  const rim = material.edgeRim.strength
  const hi = material.highlight
  const edgeTop = Math.min(0.46, 0.16 + rim * 0.26 + hi * 0.07).toFixed(3)
  const edgeBottom = Math.min(0.24, 0.07 + rim * 0.14 + hi * 0.05).toFixed(3)
  const hairline = Math.min(0.16, 0.04 + rim * 0.09).toFixed(3)
  const parts = [
    `0 0 0 0.5px rgba(255,255,255,${hairline})`,
    `0 1px 0 rgba(255,255,255,${edgeTop})`,
    `0 -1px 0 rgba(200,224,255,${edgeBottom})`,
  ]
  const glow = material.glowStrength
  if (glow > 0.1) {
    const aura = Math.min(0.09, glow * 0.4).toFixed(3)
    const spread = mode === 'dark' ? 14 : 10
    parts.push(`0 0 ${spread}px rgba(255,255,255,${aura})`)
  }
  if (glow > 0.18) {
    const dropY = mode === 'dark' ? '8px' : '6px'
    const dropBlur = mode === 'dark' ? 18 : 14
    const dropA = Math.min(0.18, 0.05 + glow * 0.45).toFixed(3)
    parts.push(`0 ${dropY} ${dropBlur}px rgba(0,0,0,${dropA})`)
  }
  return parts.join(', ')
}

function deriveLiquidGlassDataPlaneBg(glass: ThemeGlass): string {
  const paneA = parseRgbaAlpha(glass.bg)
  const target = Math.min(0.32, Math.max(paneA * 4.5, paneA + 0.1))
  return withRgbaAlpha(glass.bg, target)
}

/** Bottom lip — glass thickness curving down at the pane edge. */
function deriveLiquidGlassEdgeCurve(mode: ThemeMode, docked: boolean): string {
  const lip = mode === 'dark' ? '0.05' : '0.036'
  const pool = mode === 'dark' ? '0.028' : '0.02'
  if (docked) {
    return `inset 0 -8px 14px -4px rgba(255,255,255,${pool}), inset 0 -1px 0 rgba(210,228,255,${lip})`
  }
  return `inset 0 -14px 22px -6px rgba(255,255,255,${pool}), inset 0 -1px 0 rgba(210,228,255,${lip})`
}

/** Unified pane lens — one wash from the title row down (not per-tier seams). */
function deriveLiquidGlassPaneLensWash(material: Material, mode: ThemeMode): string {
  const rim = material.edgeRim.strength
  const peak = mode === 'dark' ? 0.082 : 0.058
  const top = Math.min(0.11, peak + rim * 0.035).toFixed(3)
  const mid = (Number(top) * 0.44).toFixed(3)
  const low = (Number(top) * 0.16).toFixed(3)
  const trail = (Number(top) * 0.05).toFixed(3)
  return `linear-gradient(180deg, rgba(255,255,255,${top}) 0%, rgba(255,255,255,${mid}) 5%, rgba(255,255,255,${low}) 16%, rgba(255,255,255,${trail}) 32%, transparent 56%)`
}

/** Crown + side falloff — convex glass read on the pane shell. */
function deriveLiquidGlassPaneLensCurve(material: Material, mode: ThemeMode): string {
  const rim = material.edgeRim.strength
  const crown = Math.min(0.09, (mode === 'dark' ? 0.055 : 0.04) + rim * 0.04).toFixed(3)
  const side = Math.min(0.04, 0.018 + rim * 0.02).toFixed(3)
  return `radial-gradient(ellipse 128% 68px at 50% -6%, rgba(255,255,255,${crown}) 0%, transparent 66%), radial-gradient(ellipse 16% 92% at 0% 42%, rgba(255,255,255,${side}) 0%, transparent 74%), radial-gradient(ellipse 16% 92% at 100% 42%, rgba(255,255,255,${side}) 0%, transparent 74%)`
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
    let sheenPeak = mult.sheenPeak
    if (material.gradient.kind === 'liquidGlass') {
      if (tier === 'paneHeader') sheenPeak *= 0.4
      else if (tier === 'chrome') sheenPeak *= 0.72
    }
    tierSheen[tier] = scaleSheen(sheen, sheenPeak) ?? noneStack()

    const metalBody = material.gradient.kind === 'metalSweep' && tier === 'paneBody'
    const liquidGlassBody = material.gradient.kind === 'liquidGlass' && tier === 'paneBody'
    const glassBody = metalBody || liquidGlassBody
    let specMult =
      glassBody && mult.specularPeak <= 0
        ? mult.sheenPeak * (liquidGlassBody ? 0.65 : 1)
        : mult.specularPeak
    let rimMult =
      glassBody && mult.rimPeak <= 0 ? mult.sheenPeak * (liquidGlassBody ? 0.85 : 0.9) : mult.rimPeak
    if (material.gradient.kind === 'liquidGlass') {
      if (tier === 'paneHeader') {
        specMult *= 0.3
        rimMult *= 0.34
      } else if (tier === 'chrome') {
        specMult *= 0.68
        rimMult *= 0.72
      }
    }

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
      if (material.gradient.kind === 'liquidGlass') {
        if (tier === 'paneHeader') {
          tokens[`--material-${tier}-sheen-opacity`] = chroma.mode === 'dark' ? '0.34' : '0.32'
          tokens[`--material-${tier}-sheen-blend`] = 'soft-light'
          tokens[`--material-${tier}-lighting-blend`] = 'soft-light'
        } else if (tier === 'chrome') {
          tokens[`--material-${tier}-sheen-opacity`] = chroma.mode === 'dark' ? '0.58' : '0.52'
          tokens[`--material-${tier}-sheen-blend`] = 'soft-light'
        } else if (tier === 'paneBody') {
          tokens[`--material-${tier}-sheen-opacity`] = chroma.mode === 'dark' ? '0.68' : '0.6'
          tokens[`--material-${tier}-sheen-blend`] = 'soft-light'
          tokens[`--material-${tier}-lighting-blend`] = 'overlay'
        }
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
    tokens['--material-pane-border'] = 'transparent'
    tokens['--material-pane-highlight'] = 'transparent'
    tokens['--glass-border'] = 'transparent'
    tokens['--material-pane-inset-highlight'] = 'none'
    tokens['--material-pane-exterior-rim'] = deriveLiquidGlassExteriorRim(material, chroma.mode)
    tokens['--material-pane-exterior-rim-docked'] = deriveLiquidGlassExteriorRimDocked(material)
    tokens['--material-pane-backdrop'] =
      'blur(var(--glass-blur)) saturate(var(--glass-saturation)) brightness(1.02)'
    tokens['--material-pane-backdrop-docked'] =
      'blur(calc(var(--glass-blur) * 0.86)) saturate(calc(var(--glass-saturation) * 0.9)) brightness(1.01)'
    tokens['--material-pane-header-backdrop'] = 'none'
    tokens['--material-pane-header-backdrop-docked'] = 'none'
    tokens['--material-pane-header-divider'] = 'transparent'
    tokens['--material-pane-header-bg'] = 'transparent'
    tokens['--material-pane-header-bg-image'] = 'none'
    tokens['--material-pane-header-mask'] = 'none'
    tokens['--material-pane-lens-wash'] = deriveLiquidGlassPaneLensWash(material, chroma.mode)
    tokens['--material-pane-lens-curve'] = deriveLiquidGlassPaneLensCurve(material, chroma.mode)
    tokens['--material-data-plane-bg'] = deriveLiquidGlassDataPlaneBg(glass)
    tokens['--material-pane-edge-curve'] = deriveLiquidGlassEdgeCurve(chroma.mode, false)
    tokens['--material-pane-edge-curve-docked'] = deriveLiquidGlassEdgeCurve(chroma.mode, true)
    tokens['--material-chrome-inset-divider'] = 'transparent'
    tokens['--material-chrome-nested-sheen-scale'] = '0'
    tokens['--material-paneHeader-docked-sheen-scale'] = '0.88'
    tokens['--material-paneHeader-docked-lighting-opacity'] = '0.58'
  } else {
    tokens['--material-pane-inset-highlight'] = 'none'
    tokens['--material-pane-exterior-rim'] = 'none'
    tokens['--material-pane-exterior-rim-docked'] = 'none'
    tokens['--material-pane-backdrop-docked'] = 'none'
    tokens['--material-pane-header-backdrop'] = 'none'
    tokens['--material-pane-header-backdrop-docked'] = 'none'
    tokens['--material-pane-header-bg-image'] = 'none'
    tokens['--material-pane-header-mask'] = 'none'
    tokens['--material-pane-lens-wash'] = 'none'
    tokens['--material-pane-lens-curve'] = 'none'
    tokens['--material-data-plane-bg'] = 'transparent'
    tokens['--material-pane-edge-curve'] = 'none'
    tokens['--material-pane-edge-curve-docked'] = 'none'
    tokens['--material-chrome-inset-divider'] = 'var(--border-frost-subtle)'
    tokens['--material-chrome-nested-sheen-scale'] = '1'
    tokens['--material-paneHeader-docked-sheen-scale'] = '1'
    tokens['--material-paneHeader-docked-lighting-opacity'] = '1'
  }

  if (material.gradient.kind === 'liquidGlass') {
    tokens[tierToken('paneHeader', 'sheen')] = noneStack()
    tokens[tierToken('paneHeader', 'specular')] = noneStack()
    tokens[tierToken('paneHeader', 'rim')] = noneStack()
    tokens[tierToken('paneBody', 'sheen')] = noneStack()
    tokens[tierToken('paneBody', 'specular')] = noneStack()
    tokens[tierToken('paneBody', 'rim')] = noneStack()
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
