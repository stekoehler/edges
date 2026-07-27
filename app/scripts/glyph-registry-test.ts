/** WP-E — glyph registry: shape + symbol + swatch colors. */

import {
  CANONICAL_GLYPH_SPECS,
  GLYPH_SWATCHES,
  glyphPrefDiff,
  glyphSwatchCssVar,
  migrateLegacyGlyphOverrides,
  resolveGlyphSpec,
  setRuntimeGlyphOverrides,
  glyphPrefsAtDefaults,
} from '../src/lib/studio/glyphRegistry'
import { buildTheme } from '../src/lib/theme/buildTheme'
import { defaultDeriveForPreset } from '../src/lib/theme/types'
import defaultInput from '../src/lib/theme/anchors.default.json'
import { JUMP_MARK, SPIN_MARK, GLYPH_SYMBOL_FOUR_POINTED_STAR, GLYPH_SYMBOL_ICE_SKATE, GLYPH_SYMBOL_OPTIONS, GLYPH_SIZE_DEFAULT, clampGlyphScale, formatGlyphScale, glyphLayoutMetrics, glyphShapeStroke, glyphSymbolStroke, glyphSymbolPickerOptions, isGlyphSymbolOption, scaledSymbolNudge, scaledSymbolSize } from '../src/lib/studio/glyphs'
import { GLYPH_SHAPE_OPTIONS, glyphShapePickerOptions } from '../src/lib/studio/glyphShapeCatalog'
import { glyphShapeRenderPlan, glyphShapeUnitPath } from '../src/lib/studio/glyphShapeRender'
import { uiScaleMultiplier, UI_SCALE_LARGE } from '../src/lib/studio/uiScale'

function assert(cond: boolean, msg: string) {
  if (!cond) throw new Error(msg)
}

const themeVars = buildTheme({
  ...defaultInput,
  derive: defaultDeriveForPreset('ice', 'light'),
}).cssVars

assert(CANONICAL_GLYPH_SPECS.jump.shape === 'none', 'jump is symbol-only')
assert(CANONICAL_GLYPH_SPECS.jump.symbol === JUMP_MARK, 'jump unicode default')
assert(CANONICAL_GLYPH_SPECS.spin.symbol === SPIN_MARK, 'spin unicode default')
assert(glyphSwatchCssVar('elements') === 'var(--jump)', 'elements swatch maps to theme var')
assert(glyphSwatchCssVar('neutral') === 'var(--accent-slate)', 'neutral swatch maps to slate anchor')
assert(glyphSwatchCssVar('path') === 'var(--path)', 'blade swatch maps to path token')
for (const swatch of GLYPH_SWATCHES) {
  const match = swatch.cssVar.match(/var\((--[^)]+)\)/)
  const token = match?.[1]
  assert(Boolean(token && themeVars[token]), `${swatch.id} swatch resolves to theme token ${swatch.cssVar}`)
}
assert(GLYPH_SHAPE_OPTIONS.some((o) => o.id === 'diamond'), 'diamond shape available')
assert(GLYPH_SHAPE_OPTIONS.some((o) => o.id === 'star'), 'star shape available')
assert(GLYPH_SHAPE_OPTIONS.some((o) => o.id === 'triangle-down'), 'inverted triangle shape available')
assert(GLYPH_SHAPE_OPTIONS.some((o) => o.id === 'star-4'), 'four-point star shape available')
assert(GLYPH_SHAPE_OPTIONS.some((o) => o.id === 'ice-skate'), 'ice skate shape available')
assert(GLYPH_SHAPE_OPTIONS.some((o) => o.id === 'heart'), 'heart shape available')
assert(GLYPH_SHAPE_OPTIONS.some((o) => o.id === 'arrow-up'), 'arrow up shape available')
assert(GLYPH_SHAPE_OPTIONS.length === 36, 'shape catalog size')
assert(Boolean(glyphShapeUnitPath('lightning')), 'lightning unit path')
assert(Boolean(glyphShapeUnitPath('teardrop')), 'teardrop unit path')
assert(Boolean(glyphShapeUnitPath('heart')), 'heart unit path')
assert(Boolean(glyphShapeUnitPath('star')?.d.includes('233-120')), 'star material outer path')
assert(Boolean(glyphShapeUnitPath('spin')), 'spin unit path')
assert(Boolean(glyphShapeRenderPlan('bullseye', 20, 20, { radius: 7, squareHalf: 5 })?.layers.length === 2), 'bullseye has ring layers')
assert(Boolean(glyphShapeUnitPath('ice-skate')), 'ice skate unit path')
assert(Boolean(glyphShapeUnitPath('cham-spiral')?.d.includes('480-400')), 'cham spiral material path')
assert(Boolean(glyphShapeRenderPlan('circle-left-half', 20, 20, { radius: 7, squareHalf: 5 })?.layers.length === 2), 'half circle has fill + ring')
assert(clampGlyphScale(99) === 2, 'glyph scale clamps high')
assert(clampGlyphScale(0.1) === 0.75, 'glyph scale clamps low')
assert(clampGlyphScale(1.13) === 1.15, 'glyph scale snaps to step')
assert(formatGlyphScale(1.25) === '1.25×', 'glyph scale formats')
assert(glyphLayoutMetrics(false, 2).radius === 14, 'glyph layout scales radius')
assert(scaledSymbolSize(JUMP_MARK, 'none', false, 2) === 22, 'symbol-only font scales')
assert(scaledSymbolSize(SPIN_MARK, 'circle', false, 2) === glyphLayoutMetrics(false, 2).inShapeFont, 'in-shape font uses layout metric')
assert(scaledSymbolNudge(SPIN_MARK, 1, 'circle').dy === 0.55, 'in-shape symbol nudged down optically')
assert(scaledSymbolNudge(SPIN_MARK, 1, 'none').dy === 1.1, 'symbol-only keeps optical nudge')
assert(glyphShapeStroke(false, 1, true, 'var(--jump)', 'var(--path)').stroke === 'var(--path)', 'outline uses swatch stroke')
assert(glyphShapeStroke(false, 1, false, 'var(--jump)', 'var(--path)').stroke === 'none', 'outline off has no stroke')
assert(glyphSymbolStroke(false, 1, true, 'var(--path)').stroke === 'var(--path)', 'symbol outline uses swatch stroke')

const migrated = migrateLegacyGlyphOverrides({
  spin: { color: 'var(--ink)', glyphChar: SPIN_MARK } as never,
})
assert(migrated.spin?.symbolColor === 'text', 'legacy color migrates to swatch')

setRuntimeGlyphOverrides({ spin: { symbolColor: 'path' } })
const overridden = resolveGlyphSpec('spin')
assert(overridden.symbolColor === 'path', 'runtime glyph override applies')
assert(overridden.symbol === SPIN_MARK, 'symbol preserved when overriding color')

setRuntimeGlyphOverrides({})
assert(glyphPrefsAtDefaults({}), 'empty overrides at defaults')
assert(!glyphPrefsAtDefaults({ jump: { shapeColor: 'text' } }), 'non-empty overrides not default')

const spinBase = CANONICAL_GLYPH_SPECS.spin
const starResolved = { ...spinBase, shape: 'star' as const }
const starDiff = glyphPrefDiff('spin', starResolved)
assert(starDiff?.shape === 'star', 'non-canonical shape is stored in diff')
const circleResolved = { ...spinBase, shape: 'circle' as const }
const circleDiff = glyphPrefDiff('spin', circleResolved)
assert(circleDiff?.shape === undefined, 'canonical circle drops shape from diff')
assert(
  resolveGlyphSpec('spin', { spin: { shape: 'star', shapeColor: 'path' } }).shape === 'star',
  'override shape applies',
)
assert(
  resolveGlyphSpec('spin', { spin: { shapeColor: 'path' } }).shape === spinBase.shape,
  'shape without override uses canonical',
)

assert(uiScaleMultiplier('default') === 1, 'default ui scale multiplier')
assert(uiScaleMultiplier('large') === UI_SCALE_LARGE, 'large ui scale multiplier')
const baseLabel = glyphLayoutMetrics(false, GLYPH_SIZE_DEFAULT, 1).labelFont
const largeLabel = glyphLayoutMetrics(false, GLYPH_SIZE_DEFAULT, UI_SCALE_LARGE).labelFont
assert(largeLabel > baseLabel, 'ui scale enlarges rink label font')

assert(GLYPH_SYMBOL_OPTIONS.length === 22, 'symbol picker catalog size')
assert(isGlyphSymbolOption(GLYPH_SYMBOL_FOUR_POINTED_STAR), 'four-pointed star in catalog')
assert(isGlyphSymbolOption(GLYPH_SYMBOL_ICE_SKATE), 'ice skate in catalog')
assert(glyphSymbolPickerOptions('?').some((o) => o.label === 'Custom'), 'legacy custom symbol preserved in picker')
assert(!glyphSymbolPickerOptions(JUMP_MARK).some((o) => o.label === 'Custom'), 'catalog symbol has no custom row')
assert(!glyphShapePickerOptions('star-8').some((o) => o.label === 'Custom'), 'catalog shape has no custom row')

console.log('[SUCCESS]: glyph-registry-test passed')
