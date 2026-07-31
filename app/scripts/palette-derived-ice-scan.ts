/** Derived content colors vs rink ice-surface — both modes. */
import { THEME_PRESETS } from '../src/lib/theme/themePresets'
import { buildTheme } from '../src/lib/theme/buildTheme'
import input from '../src/lib/theme/anchors.default.json'
import { defaultDeriveForMode, type ThemeInput } from '../src/lib/theme/types'
import { contrastRatio } from '../src/lib/theme/oklch'

const MIN = 3.0
for (const preset of THEME_PRESETS) {
  for (const mode of ['light', 'dark'] as const) {
    const anchors = mode === 'dark' && preset.darkAnchors ? preset.darkAnchors : preset.anchors
    if (mode === 'dark' && !preset.darkAnchors) continue
    const out = buildTheme({
      ...(input as ThemeInput),
      anchors,
      glass: preset.glass,
      mode,
      derive: defaultDeriveForMode(mode),
      status: {
        ...input.status,
        info: anchors.chrome,
        warn: preset.system.warn,
        successText: preset.system.success,
      },
    })
    const ice = out.cssVars['--ice-surface']
    const jump = out.cssVars['--jump']
    const path = out.accents.teal
    const notes = out.trackLanes.notes?.color ?? ''
    const row: string[] = []
    if (contrastRatio(jump, ice) < MIN) row.push(`elements=${contrastRatio(jump, ice).toFixed(2)}`)
    if (contrastRatio(path, ice) < MIN) row.push(`path=${contrastRatio(path, ice).toFixed(2)}`)
    if (notes && contrastRatio(notes, ice) < MIN) row.push(`notes=${contrastRatio(notes, ice).toFixed(2)}`)
    if (row.length) console.log(`${preset.id} ${mode}: ${row.join(', ')}`)
  }
}
