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
import { paneStrategyFor } from './paneStrategies'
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
function deriveLiquidGlassExteriorRimDocked(material: Material, mode: ThemeMode): string {
  const hairline = Math.min(
    mode === 'light' ? 0.14 : 0.1,
    (mode === 'light' ? 0.038 : 0.028) + material.edgeRim.strength * (mode === 'light' ? 0.078 : 0.065),
  ).toFixed(3)
  if (mode === 'light') {
    const top = Math.min(0.28, 0.12 + material.edgeRim.strength * 0.22).toFixed(3)
    return `0 0 0 0.5px rgba(255,255,255,${hairline}), inset 0 1px 0 rgba(255,255,255,${top})`
  }
  return `0 0 0 0.5px rgba(255,255,255,${hairline})`
}

/** Exterior rim strokes only — outer halo is opt-in via glowStrength, not edgeRim. */
function deriveLiquidGlassExteriorRim(material: Material, mode: ThemeMode): string {
  const rim = material.edgeRim.strength
  const hi = material.highlight
  const edgeTop = Math.min(0.46, (mode === 'dark' ? 0.16 : 0.18) + rim * 0.26 + hi * 0.07).toFixed(3)
  const edgeBottom = Math.min(0.24, (mode === 'dark' ? 0.07 : 0.08) + rim * 0.14 + hi * 0.05).toFixed(3)
  const hairline = Math.min(0.18, (mode === 'dark' ? 0.04 : 0.05) + rim * 0.09).toFixed(3)
  const parts = [
    `0 0 0 0.5px rgba(255,255,255,${hairline})`,
    `0 1px 0 rgba(255,255,255,${edgeTop})`,
    `0 -1px 0 rgba(200,224,255,${edgeBottom})`,
  ]
  if (mode === 'light') {
    const prismL = Math.min(0.22, 0.08 + rim * 0.12).toFixed(3)
    const prismR = Math.min(0.18, 0.06 + rim * 0.1).toFixed(3)
    const depth = Math.min(0.16, 0.05 + rim * 0.08).toFixed(3)
    parts.push(`-1px 0 0 rgba(176,210,255,${prismL})`)
    parts.push(`1px 0 0 rgba(255,196,228,${prismR})`)
    parts.push(`0 10px 22px -8px rgba(58,72,98,${depth})`)
  }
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

/** Frosted backdrop — light leans on saturation + blur for vibrancy, not opaque fill. */
function deriveLiquidGlassBackdrop(mode: ThemeMode): string {
  const blur = 'blur(var(--glass-blur)) saturate(var(--glass-saturation))'
  if (mode === 'dark') return `${blur} brightness(1.02)`
  return `${blur} saturate(calc(var(--glass-saturation) * 1.06)) brightness(1.04)`
}

function deriveLiquidGlassBackdropDocked(mode: ThemeMode): string {
  if (mode === 'dark') {
    return 'blur(calc(var(--glass-blur) * 0.86)) saturate(calc(var(--glass-saturation) * 0.9)) brightness(1.01)'
  }
  return 'blur(calc(var(--glass-blur) * 0.92)) saturate(calc(var(--glass-saturation) * 1.02)) brightness(1.035)'
}

/** Bottom lip — glass thickness curving down at the pane edge. */
function deriveLiquidGlassEdgeCurve(mode: ThemeMode, docked: boolean): string {
  const lip = mode === 'dark' ? '0.05' : docked ? '0.056' : '0.042'
  const pool = mode === 'dark' ? '0.028' : docked ? '0.034' : '0.026'
  if (docked) {
    return `inset 0 -10px 16px -4px rgba(255,255,255,${pool}), inset 0 -1px 0 rgba(200,220,248,${lip})`
  }
  return `inset 0 -14px 22px -6px rgba(255,255,255,${pool}), inset 0 -1px 0 rgba(210,228,255,${lip})`
}

function deriveLiquidGlassInsetHighlight(mode: ThemeMode, rim: number): string {
  if (mode === 'dark') return 'none'
  const top = Math.min(0.38, 0.2 + rim * 0.28).toFixed(3)
  const bottom = Math.min(0.2, 0.08 + rim * 0.18).toFixed(3)
  return `inset 0 1px 0 rgba(255,255,255,${top}), inset 0 -1px 0 rgba(120,145,182,${bottom})`
}

/** Spectral perimeter ring — Apple liquid-glass edge refraction cue (light only). */
function deriveLiquidGlassPrismRing(rim: number): string {
  const peak = Math.min(0.46, 0.26 + rim * 0.28).toFixed(3)
  const cool = (Number(peak) * 0.52).toFixed(3)
  const rose = (Number(peak) * 0.42).toFixed(3)
  const mint = (Number(peak) * 0.45).toFixed(3)
  const violet = (Number(peak) * 0.48).toFixed(3)
  const tail = (Number(peak) * 0.9).toFixed(3)
  return `conic-gradient(from 212deg at 50% 48%, rgba(255,255,255,${peak}) 0deg, rgba(176,210,255,${cool}) 62deg, rgba(255,178,220,${rose}) 128deg, rgba(168,236,228,${mint}) 196deg, rgba(206,186,255,${violet}) 264deg, rgba(255,255,255,${tail}) 360deg)`
}

/** Dark thickness pool — bottom-weighted lensing (light only). */
function deriveLiquidGlassBevelShade(rim: number): string {
  const deep = Math.min(0.28, 0.12 + rim * 0.2).toFixed(3)
  const mid = Math.min(0.14, 0.055 + rim * 0.11).toFixed(3)
  return `linear-gradient(180deg, transparent 48%, rgba(96,116,148,${mid}) 76%, rgba(62,78,108,${deep}) 100%)`
}

/** Unified pane lens — cool frost in light (white-only washes disappear on the void). */
function deriveLiquidGlassPaneLensWash(material: Material, mode: ThemeMode): string {
  const rim = material.edgeRim.strength
  if (mode === 'light') {
    const peak = Math.min(0.18, 0.108 + rim * 0.055)
    const top = peak.toFixed(3)
    const mid = (peak * 0.62).toFixed(3)
    const low = (peak * 0.28).toFixed(3)
    const floor = (peak * 0.11).toFixed(3)
    const shade = Math.min(0.09, 0.04 + rim * 0.028).toFixed(3)
    return [
      `linear-gradient(180deg, rgba(255,255,255,${top}) 0%, rgba(225,236,252,${mid}) 6%, rgba(200,218,242,${low}) 18%, rgba(175,195,220,${floor}) 34%, transparent 64%)`,
      `linear-gradient(0deg, rgba(88,108,138,${shade}) 0%, transparent 24%)`,
    ].join(', ')
  }
  const peak = 0.082
  const top = Math.min(0.12, peak + rim * 0.038).toFixed(3)
  const mid = (Number(top) * 0.44).toFixed(3)
  const low = (Number(top) * 0.16).toFixed(3)
  const trail = (Number(top) * 0.05).toFixed(3)
  return `linear-gradient(180deg, rgba(255,255,255,${top}) 0%, rgba(255,255,255,${mid}) 5%, rgba(255,255,255,${low}) 16%, rgba(255,255,255,${trail}) 32%, transparent 56%)`
}

/** Crown + side falloff — convex glass read on the pane shell. */
function deriveLiquidGlassPaneLensCurve(material: Material, mode: ThemeMode): string {
  const rim = material.edgeRim.strength
  if (mode === 'light') {
    const crown = Math.min(0.15, 0.078 + rim * 0.052).toFixed(3)
    const side = Math.min(0.072, 0.04 + rim * 0.03).toFixed(3)
    return [
      `radial-gradient(ellipse 132% 78px at 50% -10%, rgba(255,255,255,${crown}) 0%, transparent 60%)`,
      `radial-gradient(ellipse 22% 96% at 0% 44%, rgba(190,210,238,${side}) 0%, transparent 70%)`,
      `radial-gradient(ellipse 22% 96% at 100% 44%, rgba(190,210,238,${side}) 0%, transparent 70%)`,
    ].join(', ')
  }
  const crown = Math.min(0.1, 0.055 + rim * 0.04).toFixed(3)
  const side = Math.min(0.05, 0.018 + rim * 0.02).toFixed(3)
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
    tokens['--material-pane-inset-highlight'] = deriveLiquidGlassInsetHighlight(
      chroma.mode,
      material.edgeRim.strength,
    )
    tokens['--material-pane-exterior-rim'] = deriveLiquidGlassExteriorRim(material, chroma.mode)
    tokens['--material-pane-exterior-rim-docked'] = deriveLiquidGlassExteriorRimDocked(
      material,
      chroma.mode,
    )
    tokens['--material-pane-backdrop'] = deriveLiquidGlassBackdrop(chroma.mode)
    tokens['--material-pane-backdrop-docked'] = deriveLiquidGlassBackdropDocked(chroma.mode)
    tokens['--material-pane-header-backdrop'] = 'none'
    tokens['--material-pane-header-backdrop-docked'] = 'none'
    tokens['--material-pane-header-divider'] = 'transparent'
    tokens['--material-pane-header-bg'] = 'transparent'
    tokens['--material-pane-header-bg-image'] = 'none'
    tokens['--material-pane-header-mask'] = 'none'
    tokens['--material-pane-lens-wash'] = deriveLiquidGlassPaneLensWash(material, chroma.mode)
    tokens['--material-pane-lens-curve'] = deriveLiquidGlassPaneLensCurve(material, chroma.mode)
    tokens['--material-pane-lens-blend'] = chroma.mode === 'light' ? 'normal' : 'soft-light'
    tokens['--material-pane-lens-opacity'] = chroma.mode === 'light' ? '1' : '0.9'
    tokens['--material-pane-prism-ring'] =
      chroma.mode === 'light' ? deriveLiquidGlassPrismRing(material.edgeRim.strength) : 'none'
    tokens['--material-pane-bevel-shade'] =
      chroma.mode === 'light' ? deriveLiquidGlassBevelShade(material.edgeRim.strength) : 'none'
    tokens['--material-data-plane-bg'] = deriveLiquidGlassDataPlaneBg(glass)
    tokens['--material-pane-edge-curve'] = deriveLiquidGlassEdgeCurve(chroma.mode, false)
    tokens['--material-pane-edge-curve-docked'] = deriveLiquidGlassEdgeCurve(chroma.mode, true)
    tokens['--material-chrome-inset-divider'] = 'transparent'
    tokens['--material-chrome-nested-sheen-scale'] = '0'
    tokens['--material-paneHeader-docked-sheen-scale'] = '0.88'
    tokens['--material-paneHeader-docked-lighting-opacity'] = '0.58'
    tokens['--material-list-rim'] = deriveLiquidGlassExteriorRim(material, chroma.mode)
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
    tokens['--material-pane-lens-blend'] = 'soft-light'
    tokens['--material-pane-lens-opacity'] = '0.9'
    tokens['--material-pane-prism-ring'] = 'none'
    tokens['--material-pane-bevel-shade'] = 'none'
    tokens['--material-data-plane-bg'] = 'transparent'
    tokens['--material-pane-edge-curve'] = 'none'
    tokens['--material-pane-edge-curve-docked'] = 'none'
    tokens['--material-chrome-inset-divider'] = 'var(--border-frost-subtle)'
    tokens['--material-chrome-nested-sheen-scale'] = '1'
    tokens['--material-paneHeader-docked-sheen-scale'] = '1'
    tokens['--material-paneHeader-docked-lighting-opacity'] = '1'
    tokens['--material-list-rim'] = 'none'
  }

  if (material.gradient.kind === 'liquidGlass') {
    tokens[tierToken('paneHeader', 'sheen')] = noneStack()
    tokens[tierToken('paneHeader', 'specular')] = noneStack()
    tokens[tierToken('paneHeader', 'rim')] = noneStack()
    tokens[tierToken('paneBody', 'sheen')] = noneStack()
    tokens[tierToken('paneBody', 'specular')] = noneStack()
    tokens[tierToken('paneBody', 'rim')] = noneStack()
  }

  paneStrategyFor(material).applyPaneShellTokens(tokens)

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
