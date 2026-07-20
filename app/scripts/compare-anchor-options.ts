/**
 * Phase 4a — compare anchor consolidation vs pre-Option-D shipped colors.
 * Run from app/: npx tsx scripts/compare-anchor-options.ts
 */
import { readFileSync } from 'node:fs'
import { buildTheme } from '../src/lib/theme/buildTheme'
import {
  deriveAnnotationFamily,
  deriveBladeFamily,
  deriveThemeSpec,
} from '../src/lib/theme/deriveTheme'
import { hexToRgb } from '../src/lib/theme/oklch'
import type { ThemeInput } from '../src/lib/theme/types'

/** Shipped hex values before Option D (nine-anchor model). */
const SHIPPED = {
  path: '#04bfad',
  depth: '#01403a',
  movement: '#bfcc76',
  chapters: '#6b5b95',
  stepsLane: '#7fa318',
  notesLane: '#e85d4a',
}

const input = JSON.parse(
  readFileSync('src/lib/theme/anchors.default.json', 'utf8'),
) as ThemeInput

function hexDistance(a: string, b: string): number {
  const ra = hexToRgb(a)
  const rb = hexToRgb(b)
  if (!ra || !rb) return 999
  return Math.sqrt((ra.r - rb.r) ** 2 + (ra.g - rb.g) ** 2 + (ra.b - rb.b) ** 2)
}

const derived = deriveThemeSpec(input.anchors, input.glass)
const output = buildTheme(input)
const blade = deriveBladeFamily(input.anchors.path)
const ann = deriveAnnotationFamily(input.anchors.annotations)

const rows: [string, string, string][] = [
  ['path / teal', SHIPPED.path, blade.path],
  ['depth / forest', SHIPPED.depth, blade.depth],
  ['movement / sage', SHIPPED.movement, blade.movement],
  ['steps lane', SHIPPED.stepsLane, output.trackLanes.steps?.color ?? ''],
  ['notes lane', SHIPPED.notesLane, output.trackLanes.expression?.color ?? ''],
  ['chapters lane', SHIPPED.chapters, output.trackLanes.chapters?.color ?? ''],
  ['theatrical lane', '#028a7d', output.trackLanes.theatrical?.color ?? ''],
]

console.log('\n=== Option D wired — parity vs shipped ===\n')
console.log('TOKEN'.padEnd(18), 'SHIPPED'.padEnd(10), 'NOW'.padEnd(10), 'Δ RGB')
for (const [label, shipped, now] of rows) {
  const d = hexDistance(shipped, now)
  const flag = d > 10 ? ' ← visible' : ''
  console.log(label.padEnd(18), shipped.padEnd(10), now.padEnd(10), d.toFixed(1) + flag)
}

console.log('\nCoach pickers:', Object.keys(input.anchors).length)
console.log('Derived families:', { blade, annotations: ann })
console.log(`Frost palette-300: ${derived.palette['300']}`)
