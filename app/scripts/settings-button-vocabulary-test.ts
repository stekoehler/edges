/**
 * Settings panels must use .settings-actions + .settings-reset-btn — not builder .inline-btn.
 * Run: npx vite-node scripts/settings-button-vocabulary-test.ts
 */
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join, resolve } from 'node:path'

const SETTINGS_DIR = resolve(import.meta.dirname, '../src/lib/components/settings')

function walk(dir: string): string[] {
  const out: string[] = []
  for (const name of readdirSync(dir)) {
    const path = join(dir, name)
    if (statSync(path).isDirectory()) {
      out.push(...walk(path))
    } else if (name.endsWith('.svelte')) {
      out.push(path)
    }
  }
  return out
}

const violations: string[] = []
for (const file of walk(SETTINGS_DIR)) {
  const rel = file.replace(SETTINGS_DIR + '/', '')
  const text = readFileSync(file, 'utf-8')
  if (/\binline-btn\b/.test(text)) {
    violations.push(`${rel}: uses .inline-btn (use .settings-reset-btn in .settings-actions)`)
  }
}

if (violations.length) {
  for (const v of violations) console.error(`[FAIL]: ${v}`)
  process.exit(1)
}

process.stdout.write(JSON.stringify({ ok: true, files: walk(SETTINGS_DIR).length }) + '\n')
