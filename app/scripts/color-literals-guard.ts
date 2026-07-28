/** Fail CI when hardcoded color literals exceed cap (Phase 2d + dark-mode guard). */

import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'

const ROOT = join(import.meta.dirname, '../src')
const SCAN_ROOTS = [join(ROOT, 'lib'), join(ROOT, 'app.css')]
const LITERAL_CAP = 50
const HEX = /#[0-9a-fA-F]{3,8}\b/g
const RGBA = /rgba?\(\s*[\d.,\s%]+\s*\)/g

const SKIP_DIR_NAMES = new Set(['generated'])
const SKIP_PATH_PARTS = ['/theme/anchors', '/theme/themePresets', '/theme/showcasePresets', '/theme/paletteProposalTemplates', '/theme/paletteProposalDark', '/lib/export']
const SKIP_FILE_SUFFIXES = ['.json']

function shouldScanFile(path: string): boolean {
  if (SKIP_FILE_SUFFIXES.some((s) => path.endsWith(s))) return false
  return path.endsWith('.svelte') || path.endsWith('.css') || path.endsWith('.ts')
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
    if (SKIP_PATH_PARTS.some((p) => file.includes(p))) continue
    const text = readFileSync(file, 'utf8')
    const hex = [...text.matchAll(HEX)]
    const rgba = [...text.matchAll(RGBA)].filter((m) => !m[0].includes('var(--'))
    const count = hex.length + rgba.length
    if (count > 0) {
      const rel = file.replace(ROOT + '/', '').replace(ROOT + '/', 'app/')
      byFile.push({ file: rel, count })
      total += count
    }
  }
}

byFile.sort((a, b) => b.count - a.count)

console.log(`[REPORT]: color literals — total ${total} across ${byFile.length} files`)
for (const { file, count } of byFile.slice(0, 15)) {
  console.log(`  ${count.toString().padStart(3)}  ${file}`)
}
if (byFile.length > 15) console.log(`  ... +${byFile.length - 15} more files`)

if (total > LITERAL_CAP) {
  console.error(`[ERROR]: ${total} color literals exceeds cap of ${LITERAL_CAP}`)
  process.exit(1)
}

console.log(`[SUCCESS]: color-literals-guard passed (${total}/${LITERAL_CAP})`)
