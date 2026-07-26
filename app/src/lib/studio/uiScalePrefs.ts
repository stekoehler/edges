/** Apply UI scale preset — document attribute, glyph recommendation, coach pref. */

import { setGlyphScale } from '../preferences/glyphPrefs'
import { setStudioConfig } from './studioConfig'
import {
  applyUiScaleToDocument,
  recommendedGlyphScaleForUiScale,
  type UiScale,
} from './uiScale'

export function setUiScale(scale: UiScale): void {
  applyUiScaleToDocument(scale)
  setGlyphScale(recommendedGlyphScaleForUiScale(scale))
  setStudioConfig({ uiScale: scale })
}

export function initUiScaleFromPrefs(scale: UiScale): void {
  applyUiScaleToDocument(scale)
}
