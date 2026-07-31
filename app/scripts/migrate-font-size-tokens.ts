/** One-shot migration: replace hardcoded font-size px with --type-* tokens. */

import { readFileSync, writeFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'

const ROOT = join(import.meta.dirname, '../src')
const SKIP = new Set(['generated', 'node_modules'])

const REPLACEMENTS: [RegExp, string][] = [
  [/font-size:\s*7px/g, 'font-size: var(--type-2xs)'],
  [/font-size:\s*8px/g, 'font-size: var(--type-micro)'],
  [/font-size:\s*9px/g, 'font-size: var(--type-caption)'],
  [/font-size:\s*10px/g, 'font-size: var(--type-sm)'],
  [/font-size:\s*11px/g, 'font-size: var(--type-md)'],
  [/font-size:\s*12px/g, 'font-size: var(--type-md-plus)'],
  [/font-size:\s*13px/g, 'font-size: var(--type-base)'],
  [/font-size:\s*14px/g, 'font-size: var(--type-lg)'],
  [/font-size:\s*15px/g, 'font-size: calc(15px * var(--ui-scale))'],
  [/font-size:\s*16px/g, 'font-size: var(--type-xl)'],
  [/font-size:\s*18px/g, 'font-size: calc(18px * var(--ui-scale))'],
  [/font-size:\s*22px/g, 'font-size: var(--type-display)'],
  [/font-size:\s*28px/g, 'font-size: calc(28px * var(--ui-scale))'],
]

function walk(dir: string): string[] {
  const out: string[] = []
  for (const name of readdirSync(dir)) {
    if (SKIP.has(name)) continue
    const p = join(dir, name)
    if (statSync(p).isDirectory()) out.push(...walk(p))
    else if (p.endsWith('.svelte') || p.endsWith('.css')) out.push(p)
  }
  return out
}

let changed = 0
for (const file of walk(ROOT)) {
  if (file.includes('uiScale.css')) continue
  let text = readFileSync(file, 'utf8')
  const before = text
  for (const [re, rep] of REPLACEMENTS) {
    text = text.replace(re, rep)
  }
  if (text !== before) {
    writeFileSync(file, text)
    changed++
    console.log('updated', file.replace(ROOT + '/', ''))
  }
}
console.log(`[SUCCESS]: migrated ${changed} files`)
