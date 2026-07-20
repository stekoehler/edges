/** Fail CI when hardcoded color literals exceed cap (Phase 2d). */

import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'

const COMPONENTS = join(import.meta.dirname, '../src/lib/components')
const LITERAL_CAP = 50
const HEX = /#[0-9a-fA-F]{3,8}\b/g
const RGBA = /rgba?\(\s*[\d.,\s%]+\s*\)/g

const ALLOWLIST = new Set(['#fff', '#ffffff', '#FFF', '#FFFFFF'])

function walk(dir: string): string[] {
  const out: string[] = []
  for (const name of readdirSync(dir)) {
    const p = join(dir, name)
    if (statSync(p).isDirectory()) out.push(...walk(p))
    else if (name.endsWith('.svelte')) out.push(p)
  }
  return out
}

let total = 0
const byFile: { file: string; count: number }[] = []

for (const file of walk(COMPONENTS)) {
  const text = readFileSync(file, 'utf8')
  const hex = [...text.matchAll(HEX)].filter((m) => !ALLOWLIST.has(m[0]))
  const rgba = [...text.matchAll(RGBA)]
  const count = hex.length + rgba.length
  if (count > 0) {
    byFile.push({ file: file.replace(COMPONENTS + '/', ''), count })
    total += count
  }
}

byFile.sort((a, b) => b.count - a.count)

console.log(`[REPORT]: color literals in components — total ${total} across ${byFile.length} files`)
for (const { file, count } of byFile.slice(0, 15)) {
  console.log(`  ${count.toString().padStart(3)}  ${file}`)
}
if (byFile.length > 15) console.log(`  ... +${byFile.length - 15} more files`)

if (total > LITERAL_CAP) {
  console.error(`[ERROR]: ${total} color literals exceeds cap of ${LITERAL_CAP}`)
  process.exit(1)
}

console.log(`[SUCCESS]: color-literals-guard passed (${total}/${LITERAL_CAP})`)
