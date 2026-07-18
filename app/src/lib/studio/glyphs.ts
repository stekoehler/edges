/** Unicode rink-map marks (see DESIGN_STUDIO.md §4). */
export const SPIN_MARK = '\u21BB' // ↻ CLOCKWISE OPEN CIRCLE ARROW
export const POSE_MARK = '\u25BD' // ▽ WHITE DOWN-POINTING TRIANGLE
export const ANNOTATION_MARK = '*' // asterisk

/** Radius of the plain contrast ring around unicode glyphs. */
export const GLYPH_BADGE_R = 7

/** Per-glyph optical centering inside the badge (font metrics vary). */
export const GLYPH_NUDGE: Partial<Record<string, { dx: number; dy: number; size?: number }>> = {
  [SPIN_MARK]: { dx: 0.35, dy: 1.1, size: 12 },
  [POSE_MARK]: { dx: 0, dy: 0.6, size: 11 },
  [ANNOTATION_MARK]: { dx: 0, dy: 1.2, size: 12 },
}
