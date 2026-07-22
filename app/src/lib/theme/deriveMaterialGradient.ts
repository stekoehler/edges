/** Static + pointer-aware material gradient stacks from anchor chroma. */

import type { Material } from './material'

export type GradientScope = 'pane' | 'accent'

export function deriveMaterialGradientStack(
  material: Material,
  accentRgb: string,
  scope: GradientScope = 'pane',
): string | null {
  const g = material.gradient
  if (g.kind === 'none') return null

  if (g.kind === 'metalSweep') {
    if (scope === 'accent') return null
    const angle = 'var(--material-sweep-angle, 135deg)'
    const stops = g.stops ?? 7
    const parts: string[] = []
    for (let i = 0; i < stops; i++) {
      const t = i / (stops - 1)
      let l = 0.35 + t * (g.deltaL ?? 0.4)
      if (g.darkBand && t > g.darkBand.at - 0.08 && t < g.darkBand.at + 0.08) {
        l -= g.darkBand.depth ?? 0.12
      }
      const alpha = 0.08 + t * 0.14
      parts.push(`rgba(${accentRgb}, ${alpha.toFixed(3)}) ${Math.round(t * 100)}%`)
    }
    return `linear-gradient(${angle}, ${parts.join(', ')})`
  }

  if (g.kind === 'iridescent') {
    const angle = 'var(--material-sweep-angle, 120deg)'
    const phase = 'var(--material-ambient-phase, 0deg)'
    const hueShift = 'var(--material-hue-shift, 0deg)'
    const stops = g.stops ?? 6
    const fresnel = g.fresnelBias ?? 0.6
    const hues = [0, 60, 120, 180, 240, 300]

    if (scope === 'pane') {
      // Subtle sheen on glass — anchored to chroma accent, flanked by frosted base beneath.
      const peak = (g.chromaPeak ?? 0.18) * fresnel * 0.28
      const parts: string[] = [
        `rgba(${accentRgb}, ${(peak * 0.4).toFixed(3)}) 0%`,
        `rgba(${accentRgb}, ${(peak * 0.65).toFixed(3)}) 42%`,
        `rgba(${accentRgb}, ${(peak * 0.35).toFixed(3)}) 100%`,
      ]
      for (let i = 0; i < 3; i++) {
        const h = hues[i * 2]
        const alpha = (peak * 0.55).toFixed(3)
        const pos = 15 + i * 35
        parts.push(
          `hsla(calc(${h}deg + ${phase} + ${hueShift}), 68%, 58%, ${alpha}) ${pos}%`,
        )
      }
      return `linear-gradient(${angle}, ${parts.join(', ')})`
    }

    const peak = (g.chromaPeak ?? 0.18) * 0.55
    const parts = hues.slice(0, stops).map((h, i) => {
      const t = stops > 1 ? i / (stops - 1) : 0
      const alpha = (0.08 + t * peak).toFixed(3)
      return `hsla(calc(${h}deg + ${phase} + ${hueShift}), 72%, 58%, ${alpha}) ${Math.round(t * 100)}%`
    })
    return `linear-gradient(${angle}, ${parts.join(', ')})`
  }

  return null
}
