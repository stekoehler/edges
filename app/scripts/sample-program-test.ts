/**
 * The bundled sample is the first program a new coach sees, and its library row says "pass".
 * It has to follow its own ruleset, and its four copies have to be the same program.
 * Run: npx vite-node scripts/sample-program-test.ts
 */
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

import { buildLibraryDemoRow } from '../src/lib/document/library/libraryDemo'
import { checkCompliance } from '../src/lib/engine/compliance'
import { elementValue } from '../src/lib/engine/score'
import { scoreProgram } from '../src/lib/engine/programScore'
import { unpackPackage } from '../src/lib/package/edges'
import type { ProgramDocument } from '../src/lib/types'

let failed = 0
function check(label: string, cond: boolean) {
  if (cond) return
  console.error(`[FAIL]: ${label}`)
  failed++
}

const root = resolve(import.meta.dirname, '../..')
const NAME = 'example.junior-ladies-fs'
const read = (dir: string, ext: string) => readFileSync(resolve(root, dir, `${NAME}.${ext}`))

async function main() {
  const json = read('data/fixtures', 'json').toString('utf-8')
  const doc = JSON.parse(json) as ProgramDocument

  for (const f of checkCompliance(doc).filter((f) => f.status !== 'PASS')) check(`${f.status} ${f.message}`, false)
  check('library row says what is true', buildLibraryDemoRow().library?.complianceStatus === 'pass')

  for (const e of doc.events) {
    if (e.kind !== 'element' || !e.element) continue
    check(`${e.element.code}: stored value is current`, e.element.plannedBaseValue === elementValue(e.element.code, doc))
  }
  const ids = new Set(doc.events.map((e) => e.id))
  for (const e of doc.events) {
    for (const ref of [e.stepSequenceRef, e.choreoSequenceRef]) check(`${e.id}: ${ref} exists`, !ref || ids.has(ref))
  }
  // Each path starts where its event ends and leads to the next stop, so the line never jumps.
  const stops = doc.events.filter((e) => e.pathCurve?.segments?.length)
  const near = (a?: { x: number; y: number }, b?: { x: number; y: number }) =>
    a && b && Math.hypot(a.x - b.x, a.y - b.y) < 0.01
  for (const e of stops) {
    const end = e.pathCurve!.segments.at(-1)!.p3
    check(`${e.id}: path leads to another event`, doc.events.some((o) => o !== e && o.time.startSec >= e.time.startSec && near(o.entry?.pos, end)))
  }

  check('public JSON is the same', read('app/public/demo', 'json').toString('utf-8') === json)
  const packed = read('data/fixtures', 'edges')
  check('public .edges is the same', read('app/public/demo', 'edges').equals(packed))
  const pkg = await unpackPackage(new Uint8Array(packed))
  check('.edges holds the same program', JSON.stringify(pkg.program) === JSON.stringify(doc))
  check('.edges carries its music', (pkg.audioBlob?.size ?? 0) > 1_000_000)
  const { tss, tes, pcs } = scoreProgram(doc)
  const stamp = pkg.manifest.library
  check('.edges stamp has the current score', stamp?.tss === tss && stamp?.tes === tes && stamp?.pcs === pcs)
  const landing = readFileSync(resolve(root, 'app/index.html'), 'utf-8')
  check('landing page shows the current score', landing.includes(`data-live="tss">${tss.toFixed(2)}<`))
  check('.edges stamp says pass', stamp?.complianceStatus === 'pass')

  if (failed) {
    console.error(`[ERROR]: ${failed} sample program check(s) failed`)
    process.exit(1)
  }
  console.log(`[SUCCESS]: sample-program-test passed (TES ${tes}, PCS ${pcs}, TSS ${tss})`)
}

void main()
