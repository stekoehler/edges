/** Extensible gradient strategies for material tiers. */

import type { GradientKind, Material } from './material'
import type { MaterialTier } from './materialTiers'
import type { ThemeMode } from './types'

export interface ChromaContext {
  mode: ThemeMode
  accentRgb: string
}

export interface GradientStrategy {
  id: GradientKind
  /** peakScale attenuates every stop's alpha — mirrors deriveSpecular/deriveRim's own param;
   *  the tier/mode sheen-intensity matrix (materialTiers.ts) is applied through this. */
  deriveSheen(material: Material, tier: MaterialTier, ctx: ChromaContext, peakScale: number): string | null
  deriveAccentSheen(material: Material, ctx: ChromaContext, peakScale: number): string | null
  sheenBlendMode?(material: Material, tier: MaterialTier, ctx: ChromaContext): string
}

const HUES = [0, 60, 120, 180, 240, 300]

/** Architectural highlight anchor per tier — local to each shell, not pointer-driven. */
const TIER_LIGHT_ANCHOR: Partial<
  Record<MaterialTier, { radialX: string; radialY: string; sweepDeg: number }>
> = {
  chrome: { radialX: '4%', radialY: '48%', sweepDeg: 92 },
  paneHeader: { radialX: '96%', radialY: '6%', sweepDeg: 128 },
  paneBody: { radialX: '90%', radialY: '94%', sweepDeg: 152 },
  overlay: { radialX: '50%', radialY: '0%', sweepDeg: 180 },
}

function tierAnchor(tier: MaterialTier) {
  return TIER_LIGHT_ANCHOR[tier] ?? TIER_LIGHT_ANCHOR.paneHeader!
}

function tierChromaScale(tier: MaterialTier): number {
  if (tier === 'paneBody') return 0.55
  if (tier === 'overlay') return 0.78
  return 1
}

function smoothBell(t: number): number {
  return Math.sin(t * Math.PI)
}

/** Position-axis pointer owns header/chrome lighting — no baked static band underneath. */
export function tracksPositionPointer(material: Material): boolean {
  return material.pointer.axis === 'position' && material.pointer.influence > 0
}

function headerUsesPointerLighting(material: Material, tier: MaterialTier): boolean {
  return tracksPositionPointer(material) && (tier === 'chrome' || tier === 'paneHeader')
}

/** Pointer-driven linear sweep — replaces static header radial glint. */
export function derivePointerSheen(
  material: Material,
  tier: MaterialTier,
  ctx: ChromaContext,
  pointerT: number,
  influence: number,
  peakScale = 1,
): string | null {
  if (material.pointer.axis !== 'position' || material.pointer.influence <= 0) return null
  if (material.gradient.kind === 'metalSweep') {
    return metalPointerSheen(material, tier, ctx, pointerT, influence, peakScale)
  }
  if (material.gradient.kind === 'iridescent') {
    return iridescentPointerSheen(material, tier, ctx, pointerT, influence, peakScale)
  }
  return null
}

function metalPointerSheen(
  material: Material,
  tier: MaterialTier,
  ctx: ChromaContext,
  pointerT: number,
  influence: number,
  peakScale: number,
): string {
  const { mode } = ctx
  const anchor = tierAnchor(tier)
  const angle = anchor.sweepDeg
  const tierScale = tierChromaScale(tier) * peakScale
  const isHeader = tier === 'chrome' || tier === 'paneHeader'
  const { hardness, strength } = material.specular
  const band = isHeader ? 0.1 + (1 - hardness) * 0.1 : 0.24
  const baseCenter = isHeader ? 0.68 : 0.5
  const center = Math.max(
    0.08,
    Math.min(0.92, baseCenter + (pointerT - 0.5) * influence * (isHeader ? 0.58 : 0.7)),
  )
  const boost = mode === 'dark' ? 1.15 : 0.9
  const strengthScale = isHeader ? 0.14 : 0.11
  const alpha = strength * strengthScale * tierScale * boost
  const low = Math.max(0, center - band)
  const high = Math.min(1, center + band)
  const c = Math.round(center * 100)
  const l = Math.round(low * 100)
  const h = Math.round(high * 100)
  const midL = Math.round((center - band * 0.35) * 100)
  const midR = Math.round((center + band * 0.35) * 100)
  const sweep = `linear-gradient(${angle}deg, transparent ${l}%, rgba(255,255,255,${(alpha * 0.28).toFixed(3)}) ${midL}%, rgba(255,255,255,${alpha.toFixed(3)}) ${c}%, rgba(255,255,255,${(alpha * 0.32).toFixed(3)}) ${midR}%, transparent ${h}%)`
  const shift = (pointerT - 0.5) * influence * 0.12
  const lift = (mode === 'dark' ? 0.5 : 0.38) * tierScale
  const stopCount = isHeader ? 4 : 3
  const flowParts: string[] = []
  for (let i = 0; i < stopCount; i++) {
    const t = stopCount > 1 ? i / (stopCount - 1) : 0
    const pos = Math.max(0, Math.min(1, t + shift))
    const alphaFlow = (0.02 + smoothBell(1 - Math.min(1, Math.abs(t - center) / 0.5)) * 0.05) * lift
    flowParts.push(`rgba(188, 196, 206, ${alphaFlow.toFixed(3)}) ${Math.round(pos * 100)}%`)
  }
  const flow = `linear-gradient(${angle}deg, ${flowParts.join(', ')})`
  return `${sweep}, ${flow}`
}

function iridescentPointerSheen(
  material: Material,
  tier: MaterialTier,
  ctx: ChromaContext,
  pointerT: number,
  influence: number,
  peakScale: number,
): string {
  const g = material.gradient
  if (g.kind !== 'iridescent') return ''
  const { accentRgb, mode } = ctx
  const anchor = tierAnchor(tier)
  const angle = anchor.sweepDeg
  const tierScale = tierChromaScale(tier) * peakScale
  const isLight = mode === 'light'
  const fresnel = g.fresnelBias ?? 0.6
  const peakBase = (g.chromaPeak ?? 0.18) * fresnel * tierScale
  const peak = isLight ? peakBase * 0.72 : peakBase * 0.82
  const hueShift = (pointerT - 0.5) * influence * 320
  const posShift = (pointerT - 0.5) * influence * 0.22
  const stopCount = tier === 'paneBody' ? 5 : 6
  const parts: string[] = [`rgba(${accentRgb}, ${(peak * (isLight ? 0.06 : 0.08)).toFixed(3)}) 0%`]
  for (let i = 0; i < stopCount; i++) {
    const h = (HUES[i % HUES.length] + hueShift + 360) % 360
    const t = stopCount > 1 ? i / (stopCount - 1) : 0
    const pos = Math.max(0.02, Math.min(0.98, t + posShift))
    const alpha = (isLight ? 0.04 : 0.045) + smoothBell(t) * peak * (isLight ? 0.75 : 0.65)
    const sat = isLight ? '74%' : '78%'
    const lit = isLight ? (tier === 'chrome' ? '54%' : '52%') : tier === 'chrome' ? '62%' : '58%'
    parts.push(`hsla(${h.toFixed(1)}deg, ${sat}, ${lit}, ${alpha.toFixed(3)}) ${(pos * 100).toFixed(1)}%`)
  }
  parts.push(`rgba(${accentRgb}, ${(peak * 0.08).toFixed(3)}) 100%`)
  return `linear-gradient(${angle}deg, ${parts.join(', ')})`
}

function metalSheen(
  material: Material,
  tier: MaterialTier,
  ctx: ChromaContext,
  peakScale: number,
): string | null {
  if (tier === 'accent') return null
  const g = material.gradient
  if (g.kind !== 'metalSweep') return null

  const { mode } = ctx
  const anchor = tierAnchor(tier)
  const angle = `${anchor.sweepDeg}deg`
  const tierScale = tierChromaScale(tier)
  const isBody = tier === 'paneBody'
  const isHeader = tier === 'paneHeader' || tier === 'chrome'

  if (isHeader) {
    if (tracksPositionPointer(material)) return null
    const lift = mode === 'dark' ? 0.5 : 0.38
    const parts: string[] = []
    const stopCount = 3
    for (let i = 0; i < stopCount; i++) {
      const t = stopCount > 1 ? i / (stopCount - 1) : 0
      const alpha = (0.02 + smoothBell(t) * 0.05) * peakScale * tierScale * lift
      parts.push(`rgba(188, 196, 206, ${alpha.toFixed(3)}) ${Math.round(t * 100)}%`)
    }
    const flow = `linear-gradient(${angle}, ${parts.join(', ')})`
    const poolA = 0.07 * peakScale * tierScale * lift
    const glint = `radial-gradient(ellipse 42% 115% at ${anchor.radialX} ${anchor.radialY}, rgba(255,255,255,${poolA.toFixed(3)}) 0%, transparent 78%)`
    return `${glint}, ${flow}`
  }

  const boost = mode === 'dark' ? 1.2 : 0.95
  const poolA = 0.13 * peakScale * tierScale * boost
  const hotPool = `radial-gradient(ellipse 100% 72% at ${anchor.radialX} ${anchor.radialY}, rgba(255,255,255,${poolA.toFixed(3)}) 0%, rgba(232,238,246,${(poolA * 0.32).toFixed(3)}) 22%, transparent 58%)`

  const coolA = (poolA * 0.28).toFixed(3)
  const coolPool = `radial-gradient(ellipse 75% 50% at 14% 86%, rgba(196,204,214,${coolA}) 0%, transparent 55%)`

  const bandPeak = (poolA * 0.62).toFixed(3)
  const trough = (poolA * 0.34).toFixed(3)
  const band = `linear-gradient(180deg, rgba(255,255,255,${(poolA * 0.18).toFixed(3)}) 0%, rgba(255,255,255,${bandPeak}) 10%, rgba(52,60,70,${trough}) 24%, rgba(188,196,206,${(poolA * 0.1).toFixed(3)}) 52%, rgba(38,46,54,${(poolA * 0.18).toFixed(3)}) 78%, rgba(200,208,216,${(poolA * 0.08).toFixed(3)}) 100%)`

  const stopCount = Math.min(g.stops ?? 7, 4)
  const parts: string[] = []
  for (let i = 0; i < stopCount; i++) {
    const t = stopCount > 1 ? i / (stopCount - 1) : 0
    let alpha = (0.03 + smoothBell(t) * 0.1) * peakScale * tierScale * boost
    if (g.darkBand) {
      const dist = Math.abs(t - g.darkBand.at)
      if (dist < 0.22) {
        const falloff = 1 - dist / 0.22
        alpha *= 1 - g.darkBand.depth * falloff * 0.75
      }
    }
    parts.push(`rgba(178, 186, 196, ${alpha.toFixed(3)}) ${Math.round(t * 100)}%`)
  }
  const flow = `linear-gradient(${angle}, ${parts.join(', ')})`

  return `${hotPool}, ${coolPool}, ${band}, ${flow}`
}

function iridescentSpectralSheen(
  material: Material,
  tier: MaterialTier,
  ctx: ChromaContext,
  peakScale: number,
): string | null {
  const g = material.gradient
  const { accentRgb, mode } = ctx
  const anchor = tierAnchor(tier)
  const angle = `${anchor.sweepDeg}deg`
  const fresnel = g.fresnelBias ?? 0.6
  const bodyScale = tier === 'paneBody' ? 0.45 : tier === 'overlay' ? 0.6 : 1
  if (headerUsesPointerLighting(material, tier)) return null
  const isLight = mode === 'light'
  const peakBase = (g.chromaPeak ?? 0.18) * fresnel * peakScale * bodyScale
  const peak = isLight ? peakBase * 0.72 : peakBase * 0.82

  const stopCount = tier === 'paneBody' ? 4 : tier === 'paneHeader' ? 5 : 6
  const parts: string[] = [`rgba(${accentRgb}, ${(peak * (isLight ? 0.08 : 0.1)).toFixed(3)}) 0%`]
  for (let i = 0; i < stopCount; i++) {
    const h = HUES[i % HUES.length]
    const t = stopCount > 1 ? i / (stopCount - 1) : 0
    const alpha = (isLight ? 0.04 : 0.045) + smoothBell(t) * peak * (isLight ? 0.75 : 0.65)
    const sat = isLight ? '74%' : '78%'
    const lit = isLight ? (tier === 'chrome' ? '54%' : '52%') : tier === 'chrome' ? '62%' : '58%'
    parts.push(`hsla(${h}deg, ${sat}, ${lit}, ${alpha.toFixed(3)}) ${Math.round(t * 100)}%`)
  }
  parts.push(`rgba(${accentRgb}, ${(peak * 0.08).toFixed(3)}) 100%`)
  return `linear-gradient(${angle}, ${parts.join(', ')})`
}

function iridescentSheen(
  material: Material,
  tier: MaterialTier,
  ctx: ChromaContext,
  peakScale: number,
): string | null {
  const g = material.gradient
  const { accentRgb, mode } = ctx

  if (tier === 'accent') {
    const anchor = tierAnchor('paneHeader')
    const angle = `${anchor.sweepDeg}deg`
    const stops = g.stops ?? 6
    const peak = (g.chromaPeak ?? 0.18) * 0.5 * peakScale
    const parts = HUES.slice(0, stops).map((h, i) => {
      const t = stops > 1 ? i / (stops - 1) : 0
      const alpha = (0.1 + smoothBell(t) * peak).toFixed(3)
      return `hsla(${h}deg, 76%, 56%, ${alpha}) ${Math.round(t * 100)}%`
    })
    return `linear-gradient(${angle}, ${parts.join(', ')})`
  }

  const spectralTier =
    tier === 'chrome' || tier === 'paneHeader' || (mode === 'light' && tier === 'paneBody')
  if (spectralTier) {
    return iridescentSpectralSheen(material, tier, ctx, peakScale)
  }

  const anchor = tierAnchor(tier)
  const angle = `${anchor.sweepDeg}deg`
  const bodyScale = tier === 'paneBody' ? 0.32 : tier === 'overlay' ? 0.5 : 1
  const peak = (g.chromaPeak ?? 0.18) * (g.fresnelBias ?? 0.6) * 0.28 * peakScale * bodyScale
  const parts: string[] = [
    `rgba(${accentRgb}, ${(peak * 0.4).toFixed(3)}) 0%`,
    `rgba(${accentRgb}, ${(peak * 0.65).toFixed(3)}) 42%`,
    `rgba(${accentRgb}, ${(peak * 0.35).toFixed(3)}) 100%`,
  ]
  for (let i = 0; i < 2; i++) {
    const h = HUES[i * 2]
    const alpha = (peak * 0.5).toFixed(3)
    const pos = 18 + i * 38
    parts.push(`hsla(${h}deg, 66%, 56%, ${alpha}) ${pos}%`)
  }
  return `linear-gradient(${angle}, ${parts.join(', ')})`
}

export function deriveSpecular(
  material: Material,
  tier: MaterialTier,
  accentRgb: string,
  peakScale: number,
): string | null {
  const { strength, hardness } = material.specular
  const isMetal = material.gradient.kind === 'metalSweep'
  const isLiquidGlass = material.gradient.kind === 'liquidGlass'
  if (strength <= 0 || tier === 'accent' || tier === 'plain') return null
  if (headerUsesPointerLighting(material, tier) && isMetal) return null
  if (tier === 'paneBody' && !isMetal && !isLiquidGlass) return null

  const anchor = tierAnchor(tier)

  if (tier === 'paneBody' && isLiquidGlass) {
    const pool = (strength * 0.17 * peakScale).toFixed(3)
    const glint = (strength * 0.08 * peakScale).toFixed(3)
    const prism = (strength * 0.04 * peakScale).toFixed(3)
    return `radial-gradient(ellipse 120% 48% at 50% 0%, rgba(255,255,255,${pool}) 0%, transparent 62%), radial-gradient(ellipse 90% 36% at 84% 94%, rgba(210,228,255,${glint}) 0%, transparent 54%), radial-gradient(ellipse 28% 80% at 0% 50%, rgba(255,170,200,${prism}) 0%, transparent 72%), radial-gradient(ellipse 28% 80% at 100% 50%, rgba(150,205,255,${prism}) 0%, transparent 72%)`
  }

  if (tier === 'paneBody' && isMetal) {
    const pool = (strength * 0.18 * peakScale).toFixed(3)
    const glint = (strength * 0.07 * peakScale).toFixed(3)
    return `radial-gradient(ellipse 120% 45% at ${anchor.radialX} 6%, rgba(255,255,255,${pool}) 0%, rgba(220,228,236,${glint}) 35%, transparent 62%), radial-gradient(ellipse 90% 35% at 18% 92%, rgba(180,188,198,${glint}) 0%, transparent 50%)`
  }

  const headerMetal = isMetal && (tier === 'chrome' || tier === 'paneHeader')
  const headerGlass = isLiquidGlass && (tier === 'chrome' || tier === 'paneHeader')
  const angle = `${anchor.sweepDeg}deg`
  const band = headerMetal
    ? 0.1 + (1 - hardness) * 0.1
    : headerGlass
      ? 0.12 + (1 - hardness) * 0.08
      : isMetal
        ? 0.22 + (1 - hardness) * 0.18
        : 0.08 + hardness * 0.12
  const center = headerMetal
    ? 0.72
    : headerGlass
      ? 0.22
      : isMetal
        ? 0.46 + (1 - hardness) * 0.1
        : 0.4 + (1 - hardness) * 0.18
  const strengthScale = headerMetal
    ? 0.14
    : headerGlass
      ? tier === 'paneHeader'
        ? 0.06
        : 0.14
      : isMetal
        ? 0.3
        : 0.32
  const alpha = (strength * strengthScale * peakScale).toFixed(3)
  const low = Math.max(0, center - band)
  const high = Math.min(1, center + band)
  const c = Math.round(center * 100)
  const l = Math.round(low * 100)
  const h = Math.round(high * 100)
  const midL = Math.round((center - band * 0.35) * 100)
  const midR = Math.round((center + band * 0.35) * 100)

  if (isMetal) {
    return `linear-gradient(${angle}, transparent ${l}%, rgba(255,255,255,${(Number(alpha) * 0.28).toFixed(3)}) ${midL}%, rgba(255,255,255,${alpha}) ${c}%, rgba(255,255,255,${(Number(alpha) * 0.32).toFixed(3)}) ${midR}%, transparent ${h}%)`
  }
  if (isLiquidGlass) {
    const lead = tier === 'paneHeader' ? 0.22 : 0.48
    return `linear-gradient(${angle}, rgba(255,255,255,${(Number(alpha) * lead).toFixed(3)}) 0%, rgba(255,255,255,${alpha}) ${c}%, transparent ${h}%)`
  }
  return `linear-gradient(${angle}, transparent ${l}%, rgba(255,255,255,${alpha}) ${c}%, rgba(${accentRgb},${(Number(alpha) * 0.55).toFixed(3)}) ${c}%, transparent ${h}%)`
}

export function deriveRim(
  material: Material,
  tier: MaterialTier,
  accentRgb: string,
  peakScale: number,
): string | null {
  const { strength, side } = material.edgeRim
  const isMetal = material.gradient.kind === 'metalSweep'
  const isLiquidGlass = material.gradient.kind === 'liquidGlass'
  if (strength <= 0 || tier === 'accent' || tier === 'plain') return null
  if (tier === 'paneBody' && !isMetal && !isLiquidGlass) return null

  if (tier === 'paneBody' && isLiquidGlass) {
    const top = (strength * 0.52 * peakScale).toFixed(3)
    const bottom = (strength * 0.32 * peakScale).toFixed(3)
    const prism = (strength * 0.09 * peakScale).toFixed(3)
    return `linear-gradient(180deg, rgba(255,255,255,${top}) 0%, transparent 14%), linear-gradient(180deg, transparent 86%, rgba(210,228,255,${bottom}) 100%), linear-gradient(90deg, rgba(255,175,205,${prism}) 0%, transparent 5%, transparent 95%, rgba(155,205,255,${prism}) 100%)`
  }

  if (tier === 'paneBody' && isMetal) {
    const top = (strength * 0.28 * peakScale).toFixed(3)
    const base = (strength * 0.18 * peakScale).toFixed(3)
    return `linear-gradient(180deg, rgba(255,255,255,${top}) 0%, transparent 11%), linear-gradient(180deg, transparent 89%, rgba(24,30,36,${base}) 100%)`
  }

  if (isLiquidGlass && tier === 'paneHeader') {
    const top = (strength * 0.16 * peakScale).toFixed(3)
    return `linear-gradient(180deg, rgba(255,255,255,${top}) 0%, transparent 32%)`
  }

  if (isLiquidGlass && tier === 'chrome') {
    const top = (strength * 0.44 * peakScale).toFixed(3)
    const bottom = (strength * 0.2 * peakScale).toFixed(3)
    const prism = (strength * 0.05 * peakScale).toFixed(3)
    return `linear-gradient(180deg, rgba(255,255,255,${top}) 0%, transparent 16%), linear-gradient(180deg, transparent 86%, rgba(220,236,255,${bottom}) 100%), linear-gradient(90deg, rgba(255,180,210,${prism}) 0%, transparent 6%, transparent 94%, rgba(160,210,255,${prism}) 100%)`
  }

  if (strength <= 0 || tier === 'paneBody') return null
  const alpha = (strength * 0.2 * peakScale).toFixed(3)
  if (side === 'near') {
    return `linear-gradient(180deg, rgba(${accentRgb},${alpha}) 0%, transparent 14%)`
  }
  return `linear-gradient(180deg, transparent 86%, rgba(${accentRgb},${alpha}) 100%)`
}

const noneStrategy: GradientStrategy = {
  id: 'none',
  deriveSheen: () => null,
  deriveAccentSheen: () => null,
}

const metalSweepStrategy: GradientStrategy = {
  id: 'metalSweep',
  deriveSheen(material, tier, ctx, peakScale) {
    if (material.gradient.kind !== 'metalSweep') return null
    return metalSheen(material, tier, ctx, peakScale)
  },
  deriveAccentSheen: () => null,
  sheenBlendMode(_material, tier, ctx) {
    if (tier === 'paneBody' && ctx.mode === 'dark') return 'overlay'
    return 'soft-light'
  },
}

const iridescentStrategy: GradientStrategy = {
  id: 'iridescent',
  deriveSheen(material, tier, ctx, peakScale) {
    if (material.gradient.kind !== 'iridescent') return null
    return iridescentSheen(material, tier, ctx, peakScale)
  },
  deriveAccentSheen(material, ctx, peakScale) {
    if (material.gradient.kind !== 'iridescent') return null
    return iridescentSheen(material, 'accent', ctx, peakScale)
  },
  sheenBlendMode(material, tier, ctx) {
    if (material.gradient.kind !== 'iridescent') return 'soft-light'
    if (tier === 'chrome' || tier === 'paneHeader' || tier === 'paneBody') {
      return ctx.mode === 'dark' ? 'screen' : 'soft-light'
    }
    return 'soft-light'
  },
}

const liquidGlassStrategy: GradientStrategy = {
  id: 'liquidGlass',
  deriveSheen(material, tier, ctx, peakScale) {
    if (material.gradient.kind !== 'liquidGlass') return null
    if (tier === 'accent' || tier === 'plain') return null
    const { mode } = ctx
    const tierScale = tierChromaScale(tier) * (tier === 'paneHeader' ? 0.42 : 1) * peakScale
    const lift = mode === 'dark' ? 0.045 : 0.032
    if (tier === 'paneBody') {
      const wash = (lift * tierScale * 1.35).toFixed(3)
      const mid = (Number(wash) * 0.5).toFixed(3)
      const lower = (Number(wash) * 0.2).toFixed(3)
      return `linear-gradient(180deg, rgba(255,255,255,${wash}) 0%, rgba(255,255,255,${mid}) 16%, rgba(255,255,255,${lower}) 32%, transparent 62%)`
    }
    const alpha = (lift * tierScale).toFixed(3)
    const lower = (Number(alpha) * 0.35).toFixed(3)
    return `linear-gradient(180deg, rgba(255,255,255,${alpha}) 0%, transparent 38%, rgba(255,255,255,${lower}) 100%)`
  },
  deriveAccentSheen: () => null,
  sheenBlendMode: () => 'soft-light',
}

export const GRADIENT_STRATEGIES: Record<GradientKind, GradientStrategy> = {
  none: noneStrategy,
  metalSweep: metalSweepStrategy,
  iridescent: iridescentStrategy,
  liquidGlass: liquidGlassStrategy,
}

export function strategyFor(material: Material): GradientStrategy {
  return GRADIENT_STRATEGIES[material.gradient.kind] ?? noneStrategy
}

/** @deprecated v1 pane/accent scope — use tier sheen via pipeline */
export type GradientScope = 'pane' | 'accent'

export function deriveMaterialGradientStack(
  material: Material,
  accentRgb: string,
  scope: GradientScope = 'pane',
): string | null {
  const ctx: ChromaContext = { mode: 'light', accentRgb }
  const strategy = strategyFor(material)
  if (scope === 'accent') return strategy.deriveAccentSheen(material, ctx, 1)
  return (
    strategy.deriveSheen(material, 'paneBody', ctx, 1) ??
    strategy.deriveSheen(material, 'chrome', ctx, 1)
  )
}
