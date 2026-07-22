/** Class-keyed material CSS custom properties + legacy aliases. */

import type { Material } from './material'
import type { ThemeGlass } from './types'
import { grainOpacity, grainSvgDataUri } from './grain'
import { deriveMaterialGradientStack } from './deriveMaterialGradient'

const CHROME_BLUR_FACTOR = 0.64
const OVERLAY_BLUR_FACTOR = 0.67

export function emitMaterialTokens(
  material: Material,
  glass: ThemeGlass,
  accentRgb: string,
): Record<string, string> {
  const paneRadius = `${material.radius.window}px`
  const controlRadius = `${material.radius.control}px`
  const chromeBlur = `calc(${material.blur}px * ${CHROME_BLUR_FACTOR})`
  const overlayBlur = `calc(${material.blur}px * ${OVERLAY_BLUR_FACTOR})`

  const gradientStack = deriveMaterialGradientStack(material, accentRgb, 'pane')
  const accentGradientStack = deriveMaterialGradientStack(material, accentRgb, 'accent')
  const paneMaterialClasses = new Set<import('./material').MaterialClass>([
    'chrome',
    'pane',
    'paneHeader',
    'overlay',
  ])
  const paneGradient =
    gradientStack && material.enabledOn.some((c) => paneMaterialClasses.has(c))
      ? gradientStack
      : 'none'
  const accentGradient =
    accentGradientStack && material.enabledOn.includes('accent') ? accentGradientStack : 'none'

  const grainImage = material.grain.strength > 0 ? grainSvgDataUri(2) : 'none'
  const grainOp = grainOpacity(material.grain.strength)

  const tokens: Record<string, string> = {
    '--material-pane-radius': paneRadius,
    '--material-overlay-radius': paneRadius,
    '--material-control-radius': controlRadius,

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

    '--material-pane-gradient': paneGradient,
    '--material-accent-gradient': accentGradient,
  }

  // Legacy aliases — parity with pre-material emission
  tokens['--glass-bg'] = glass.bg
  tokens['--glass-bg-header'] = glass.bgHeader
  tokens['--glass-border'] = glass.border
  tokens['--glass-edge'] = glass.edge
  tokens['--glass-highlight'] = glass.highlight
  tokens['--glass-blur'] = `${material.blur}px`
  tokens['--glass-saturation'] = String(material.saturation)

  return tokens
}

export { CHROME_BLUR_FACTOR, OVERLAY_BLUR_FACTOR }
