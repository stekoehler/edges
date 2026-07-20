/** One-shot bulk literal → token migration across Svelte components. */

import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const COMPONENTS = join(import.meta.dirname, '../src/lib/components')

const REPLACEMENTS: [string, string][] = [
  ['rgba(185, 215, 234, 0.55)', 'var(--border-frost)'],
  ['rgba(185, 215, 234, 0.65)', 'var(--border-frost-strong)'],
  ['rgba(185, 215, 234, 0.45)', 'var(--border-frost-medium)'],
  ['rgba(185, 215, 234, 0.4)', 'var(--border-frost-row)'],
  ['rgba(185, 215, 234, 0.35)', 'var(--border-frost-subtle)'],
  ['rgba(185, 215, 234, 0.3)', 'var(--border-frost-divider)'],
  ['rgba(185, 215, 234, 0.25)', 'var(--border-frost-light)'],
  ['rgba(185, 215, 234, 0.5)', 'var(--border-frost-chip)'],
  ['rgba(255, 255, 255, 0.35)', 'var(--surface-input)'],
  ['rgba(255, 255, 255, 0.25)', 'var(--surface-input-light)'],
  ['rgba(255, 255, 255, 0.32)', 'var(--surface-input-soft)'],
  ['rgba(255, 255, 255, 0.5)', 'var(--surface-input-muted)'],
  ['rgba(255, 255, 255, 0.08)', 'var(--surface-glass-faint)'],
  ['rgba(118, 159, 205, 0.2)', 'var(--surface-accent-soft)'],
  ['rgba(118, 159, 205, 0.18)', 'var(--hover-accent)'],
  ['rgba(118, 159, 205, 0.22)', 'var(--hover-accent-medium)'],
  ['rgba(118, 159, 205, 0.85)', 'var(--active-accent-border)'],
  ['rgba(118, 159, 205, 0.65)', 'var(--border-accent)'],
  ['rgba(118, 159, 205, 0.45)', 'var(--border-accent-subtle)'],
  ['rgba(118, 159, 205, 0.16)', 'var(--surface-accent-focused)'],
  ['rgba(118, 159, 205, 0.15)', 'var(--hover-accent-subtle)'],
  ['rgba(118, 159, 205, 0.14)', 'var(--hover-accent-row)'],
  ['rgba(118, 159, 205, 0.08)', 'var(--surface-accent-row)'],
  ['rgba(118, 159, 205, 0.32)', 'var(--surface-accent-chip)'],
  ['rgba(118, 159, 205, 0.12)', 'var(--surface-accent-muted)'],
  ['rgba(204, 88, 74, 0.65)', 'var(--border-coral-strong)'],
  ['rgba(204, 88, 74, 0.55)', 'var(--border-coral)'],
  ['rgba(204, 88, 74, 0.25)', 'var(--inset-coral)'],
  ['rgba(204, 88, 74, 0.08)', 'var(--surface-coral-select)'],
  ['rgba(204, 88, 74, 0.06)', 'var(--surface-coral-muted)'],
  ['rgba(247, 251, 252, 0.85)', 'var(--surface-ice-sticky)'],
  ['rgba(90, 107, 138, 0.04)', 'var(--surface-neutral)'],
  ['rgba(90, 107, 138, 0.06)', 'var(--surface-neutral-medium)'],
  ['var(--accent-coral, #cc584a)', 'var(--accent-coral)'],
  ['rgba(var(--teal-rgb), 0.1)', 'var(--surface-teal-muted)'],
  ['rgba(var(--teal-rgb), 0.14)', 'var(--surface-teal-chip)'],
  ['rgba(var(--teal-rgb), 0.16)', 'var(--surface-teal-selected)'],
  ['rgba(var(--teal-rgb), 0.35)', 'var(--fill-teal-soft)'],
  ['rgba(var(--forest-rgb), 0.2)', 'var(--surface-forest-soft)'],
  ['rgba(var(--forest-rgb), 0.1)', 'var(--surface-forest-faint)'],
  ['rgba(255, 255, 255, 0.9)', 'var(--surface-marker)'],
  ['rgba(118, 159, 205, 0.25)', 'var(--surface-accent-highlight)'],
  ['rgba(90, 107, 138, 0.1)', 'var(--surface-neutral-strong)'],
  ['rgba(90, 107, 138, 0.2)', 'var(--border-neutral)'],
  ['rgba(90, 107, 138, 0.12)', 'var(--surface-neutral-muted)'],
  ['rgba(255, 255, 255, 0.45)', 'var(--surface-input-overlay)'],
  ['rgba(255, 255, 255, 0.28)', 'var(--surface-input-glass)'],
  ['rgba(255, 255, 255, 0.7)', 'var(--surface-input-frosted)'],
  ['rgba(185, 215, 234, 0.12)', 'var(--stripe-frost)'],
  ['rgba(185, 215, 234, 0.6)', 'var(--border-frost-emphasis)'],
  ['rgba(118, 159, 205, 0.55)', 'var(--border-accent-medium)'],
  ['rgba(118, 159, 205, 0.28)', 'var(--surface-accent-emphasis)'],
  ['rgba(12, 24, 36, 0.25)', 'var(--surface-overlay-dark)'],
  ['rgba(70, 110, 150, 0.55)', 'var(--surface-scrub-handle)'],
  ['var(--ice, #f2f6f9)', 'var(--ice)'],
  ['var(--accent-sage, #bfcc76)', 'var(--accent-sage)'],
  ['var(--accent-forest, #2e4d0c)', 'var(--accent-forest)'],
  ['rgba(255, 255, 255, 0.14)', 'var(--surface-glass-veil)'],
  ['rgba(255, 255, 255, 0.85)', 'var(--inset-glass-highlight)'],
  ['rgba(255, 255, 255, 0.2)', 'var(--surface-pane-faint)'],
  ['rgba(255, 255, 255, 0.3)', 'var(--surface-pane-muted)'],
  ['rgba(255, 255, 255, 0.4)', 'var(--surface-control-bg)'],
  ['rgba(255, 255, 255, 0.55)', 'var(--surface-segment-active)'],
  ['rgba(255, 255, 255, 0.96)', 'var(--surface-popover-strong)'],
  ['rgba(255, 255, 255, 0.97)', 'var(--surface-popover-solid)'],
  ['rgba(255, 255, 255, 0.94)', 'var(--surface-popover)'],
  ['rgba(185, 215, 234, 0.75)', 'var(--border-frost-popover)'],
  ['rgba(118, 159, 205, 0.1)', 'var(--surface-accent-faint)'],
  ['rgba(118, 159, 205, 0.35)', 'var(--ring-accent-pulse)'],
  ['rgba(46, 74, 99, 0.18)', 'var(--surface-ink-muted)'],
  ['0 8px 24px rgba(40, 70, 100, 0.12)', 'var(--shadow-menu-subtle)'],
  ['0 12px 32px rgba(46, 74, 99, 0.18)', 'var(--shadow-ink)'],
  ['0 16px 40px rgba(46, 74, 99, 0.18)', 'var(--shadow-ink)'],
  ['rgba(120, 130, 140, 0.55)', 'var(--text-decoration-muted)'],
  ['rgba(204, 88, 74, 0.45)', 'var(--border-coral-medium)'],
  ['rgba(90, 107, 138, 0.28)', 'var(--surface-neutral-overlay)'],
  ['rgba(90, 107, 138, 0.45)', 'var(--border-neutral-medium)'],
  ['rgba(247, 251, 252, 0.9)', 'var(--surface-ice-spotlight)'],
  ['rgba(100, 109, 120, 0.62)', 'var(--ring-slate)'],
]

function walk(dir: string): string[] {
  const out: string[] = []
  for (const name of readdirSync(dir)) {
    const p = join(dir, name)
    if (statSync(p).isDirectory()) out.push(...walk(p))
    else if (name.endsWith('.svelte')) out.push(p)
  }
  return out
}

let touched = 0
for (const file of walk(COMPONENTS)) {
  let text = readFileSync(file, 'utf8')
  const before = text
  for (const [from, to] of REPLACEMENTS) {
    text = text.split(from).join(to)
  }
  if (text !== before) {
    writeFileSync(file, text)
    touched++
  }
}

console.log(`[SUCCESS]: bulk token migration touched ${touched} files`)
