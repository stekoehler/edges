/** Merge generated cssVars into docs/theme-baseline.json */

import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { buildTheme } from '../src/lib/theme/buildTheme'
import type { ThemeInput } from '../src/lib/theme/types'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const repo = join(root, '..')
const input = JSON.parse(
  readFileSync(join(root, 'src/lib/theme/anchors.default.json'), 'utf8'),
) as ThemeInput
const output = buildTheme(input)
const baselinePath = join(repo, 'docs/theme-baseline.json')
const baseline = JSON.parse(readFileSync(baselinePath, 'utf8'))

baseline.css = Object.fromEntries(
  Object.entries(output.cssVars).sort(([a], [b]) => a.localeCompare(b)),
)
writeFileSync(baselinePath, `${JSON.stringify(baseline, null, 2)}\n`)
console.log(`[SUCCESS]: synced ${Object.keys(baseline.css).length} css vars to theme-baseline.json`)
