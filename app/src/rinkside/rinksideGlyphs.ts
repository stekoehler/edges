/** @commercial Rinkside — fixed glyph vocabulary (no Studio coach prefs). */

import type { ProgramEvent } from '../lib/types'
import { resolveGlyphSpec, type GlyphSpec } from '../lib/studio/glyphRegistry'
import { markerGlyphForEvent } from '../lib/studio/placement'

/** Rinkside map + sequence share one fixed scale — not coach glyph prefs. */
export const RINKSIDE_GLYPH_SCALE = 1
export const RINKSIDE_GLYPH_UI_SCALE = 1

export function rinksideGlyphSpecForEvent(event: ProgramEvent): GlyphSpec {
  return resolveGlyphSpec(markerGlyphForEvent(event), {})
}
