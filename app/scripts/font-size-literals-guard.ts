/** Fail CI when hardcoded font-size px literals appear outside uiScale.css token definitions. */

import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'

const ROOT = join(import.meta.dirname, '../src')
const SCAN_ROOTS = [join(ROOT, 'lib'), join(ROOT, 'app.css')]
const LITERAL_CAP = 0
const FONT_SIZE_PX = /font-size:\s*\d+px/g

const SKIP_DIR_NAMES = new Set(['generated'])
const ALLOWLIST = new Set(['lib/theme/uiScale.css'])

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
    if (ALLOWLIST.has(rel)) continue
    const text = readFileSync(file, 'utf8')
    const matches = text.match(FONT_SIZE_PX) ?? []
    if (matches.length > 0) {
      byFile.push({ file: rel, count: matches.length })
      total += matches.length
    }
  }
}

byFile.sort((a, b) => b.count - a.count)

console.log(`[REPORT]: font-size px literals — total ${total} across ${byFile.length} files`)
for (const { file, count } of byFile.slice(0, 20)) {
  console.log(`  ${count.toString().padStart(3)}  ${file}`)
}
if (byFile.length > 20) console.log(`  ... +${byFile.length - 20} more files`)

if (total > LITERAL_CAP) {
  console.error(`[ERROR]: ${total} hardcoded font-size px (cap ${LITERAL_CAP})`)
  process.exit(1)
}

console.log('[SUCCESS]: font-size literal guard passed')
