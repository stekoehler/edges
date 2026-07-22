/** Class-keyed material CSS custom properties — delegates to materialPipeline. */

import type { Material } from './material'
import type { ThemeGlass, ThemeMode } from './types'
import { emitMaterialTokens as composeEmit } from './materialPipeline'

export { CHROME_BLUR_FACTOR, OVERLAY_BLUR_FACTOR } from './emitMaterialTokensConstants'

export function emitMaterialTokens(
  material: Material,
  glass: ThemeGlass,
  accentRgb: string,
  mode: ThemeMode = 'light',
): Record<string, string> {
  return composeEmit(material, glass, accentRgb, mode)
}
