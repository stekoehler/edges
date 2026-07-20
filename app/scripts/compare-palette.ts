import { readFileSync } from 'node:fs'
import { buildTheme } from '../src/lib/theme/buildTheme'
import { deriveThemeSpec } from '../src/lib/theme/deriveTheme'
import type { ThemeInput } from '../src/lib/theme/types'

const OLD = {
  palette: { '100': '#f7fbfc', '200': '#d6e6f2', '300': '#b9d7ea', '400': '#769fcd' },
  surfaces: { ice: '#f7fbfc', iceSurface: '#eef6fc', frost: '#b9d7ea' },
  ink: { edge: '#6b8aab' },
  semantics: { spin: '#646d78' },
  lanes: { ruler: '#4a6278', music: '#5c6b7a', elements: '#3d7dd6', notes: '#e85d4a' },
}

const input = JSON.parse(
  readFileSync('src/lib/theme/anchors.default.json', 'utf8'),
) as ThemeInput
const d = deriveThemeSpec(input.anchors, input.glass)
const out = buildTheme(input)

const rows: [string, string, string][] = [
  ['palette-100 (ice white)', OLD.palette['100'], d.palette['100']],
  ['palette-200', OLD.palette['200'], d.palette['200']],
  ['palette-300 (frost)', OLD.palette['300'], d.palette['300']],
  ['ice-surface', OLD.surfaces.iceSurface, d.surfaces.iceSurface],
  ['edge (muted labels)', OLD.ink.edge, d.ink.edge],
  ['spin/slate semantic', OLD.semantics.spin, d.semantics.spin],
  ['ruler lane', OLD.lanes.ruler, out.trackLanes.ruler?.color ?? ''],
  ['music lane', OLD.lanes.music, out.trackLanes.music?.color ?? ''],
  ['elements lane', OLD.lanes.elements, out.trackLanes.elements?.color ?? ''],
  ['notes lane', OLD.lanes.notes, out.trackLanes.expression?.color ?? ''],
]

console.log('KEY'.padEnd(26), 'OLD'.padEnd(10), 'NOW')
for (const [k, a, b] of rows) {
  const changed = a.toLowerCase() !== b.toLowerCase() ? ' ← shifted' : ''
  console.log(k.padEnd(26), a.padEnd(10), b + changed)
}
