/** Scan preset anchors for surface separation (hue or value). */
import { THEME_PRESETS } from '../src/lib/theme/themePresets'
import { hexToOklch } from '../src/lib/theme/oklch'

function hueDrift(a: number, b: number): number {
  const d = Math.abs(a - b)
  return Math.min(d, 360 - d)
}

function separates(surface: string, color: string): boolean {
  const s = hexToOklch(surface)!
  const c = hexToOklch(color)!
  const dL = Math.abs(s.L - c.L)
  const dH = hueDrift(s.h, c.h)
  return dL >= 0.12 || dH >= 18
}

const keys = ['elements', 'path', 'annotations'] as const
let any = false
for (const preset of THEME_PRESETS) {
  for (const mode of ['light', 'dark'] as const) {
    const anchors = mode === 'dark' && preset.darkAnchors ? preset.darkAnchors : preset.anchors
    if (mode === 'dark' && !preset.darkAnchors) continue
    const fails: string[] = []
    for (const k of keys) {
      if (!separates(anchors.surface, anchors[k])) fails.push(k)
    }
    if (fails.length) {
      any = true
      console.log(`${preset.id} ${mode}: ${fails.join(', ')}`)
    }
  }
}
if (!any) console.log('[OK] all presets separate (anchor rule)')
