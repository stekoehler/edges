/** Fail CI when hardcoded height/min-height/max-height px literals grow beyond today's count
 * (DESIGN_CONTROLS.md Phase 4 — allowlist existing, block new). */

import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'

const ROOT = join(import.meta.dirname, '../src')
const SCAN_ROOTS = [join(ROOT, 'lib'), join(ROOT, 'app.css')]
const LITERAL_CAP = 28
const HEIGHT_PX = /(?:min-|max-)?height:\s*\d+px/g

const SKIP_DIR_NAMES = new Set(['generated'])

function shouldScanFile(path: string): boolean {
  return path.endsWith('.svelte') || path.endsWith('.css')
}

function walk(entry: string): string[] {
  if (!statSync(entry).isDirectory()) {
    return shouldScanFile(entry) ? [entry] : []
  }
  const out: string[] = []
  for (const name of readdirSync(entry)) {
    if (SKIP_DIR_NAMES.has(name)) continue
    const p = join(entry, name)
    if (statSync(p).isDirectory()) out.push(...walk(p))
    else if (shouldScanFile(p)) out.push(p)
  }
  return out
}

let total = 0
const byFile: { file: string; count: number }[] = []

for (const root of SCAN_ROOTS) {
  const files = statSync(root).isDirectory() ? walk(root) : [root]
  for (const file of files) {
    const rel = file.replace(ROOT + '/', '')
    const text = readFileSync(file, 'utf8')
    const matches = text.match(HEIGHT_PX) ?? []
    if (matches.length > 0) {
      byFile.push({ file: rel, count: matches.length })
      total += matches.length
    }
  }
}

byFile.sort((a, b) => b.count - a.count)

console.log(`[REPORT]: height px literals — total ${total} across ${byFile.length} files`)
for (const { file, count } of byFile.slice(0, 20)) {
  console.log(`  ${count.toString().padStart(3)}  ${file}`)
}
if (byFile.length > 20) console.log(`  ... +${byFile.length - 20} more files`)

if (total > LITERAL_CAP) {
  console.error(`[ERROR]: ${total} hardcoded height px literals exceeds cap of ${LITERAL_CAP}`)
  process.exit(1)
}

console.log(`[SUCCESS]: height-literals-guard passed (${total}/${LITERAL_CAP})`)
