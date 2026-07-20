/** Parity: generated theme matches docs/theme-baseline.json */

import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { buildTheme } from '../src/lib/theme/buildTheme'
import type { ThemeInput } from '../src/lib/theme/types'

function assert(cond: boolean, msg: string) {
  if (!cond) throw new Error(msg)
}

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const repo = join(root, '..')
const input = JSON.parse(
  readFileSync(join(root, 'src/lib/theme/anchors.default.json'), 'utf8'),
) as ThemeInput
const baseline = JSON.parse(readFileSync(join(repo, 'docs/theme-baseline.json'), 'utf8'))

const output = buildTheme(input)

for (const [key, expected] of Object.entries(baseline.css) as [string, string][]) {
  const actual = output.cssVars[key]
  assert(actual === expected, `css ${key}: ${actual} !== ${expected}`)
}

for (const [id, expected] of Object.entries(baseline.trackLanes) as [
  string,
  { label: string; color: string; clip: string },
][]) {
  const lane = output.trackLanes[id]
  assert(lane != null, `missing lane ${id}`)
  assert(lane.label === expected.label, `lane ${id} label`)
  assert(lane.color === expected.color, `lane ${id} color: ${lane.color} !== ${expected.color}`)
  assert(lane.clip === expected.clip, `lane ${id} clip: ${lane.clip} !== ${expected.clip}`)
}

assert(
  JSON.stringify(output.progressFills) === JSON.stringify(baseline.progressFills),
  'progressFills mismatch',
)

for (const [k, v] of Object.entries(baseline.anchors) as [string, string][]) {
  assert(
    (input.anchors as Record<string, string>)[k] === v,
    `anchor ${k} drift in anchors.default.json`,
  )
}

console.log('[SUCCESS]: theme-parity-test passed')
