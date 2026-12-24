/**
 * The landing page skates the bundled sample program. Its data is generated, so it has to match
 * what Studio computes for the same file, and the skater must never jump across the ice.
 * Run: npx vite-node scripts/landing-skate-test.ts
 */
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

import data from '../src/landing/generated/program-performance.json'
import { buildPacing, buildTrack, legProgress, poseAt, technicalScoreAt, type Performance } from '../src/landing/skate'
import { scoreProgram } from '../src/lib/engine/programScore'
import { skaterPositionAtSec } from '../src/lib/studio/skaterTrajectory'
import type { ProgramDocument } from '../src/lib/types'

let failed = 0
function check(label: string, cond: boolean) {
  if (cond) return
  console.error(`[FAIL]: ${label}`)
  failed++
}

const root = resolve(import.meta.dirname, '..')
const read = (path: string) => readFileSync(resolve(root, path), 'utf-8')
const doc = JSON.parse(read('public/demo/example.junior-ladies-fs.json')) as ProgramDocument
const perf = data as Performance

const score = scoreProgram(doc)
check('scores match Studio', perf.tes === score.tes && perf.pcs === score.pcs && perf.tss === score.tss)
check(
  'every element matches Studio',
  JSON.stringify(perf.elements.map((e) => [e.code, e.value, e.secondHalf])) ===
    JSON.stringify(score.elements.map((e) => [e.code, e.total, e.secondHalf])),
)
check('technical score ends on the total', technicalScoreAt(perf, perf.duration) === perf.tes)
check('technical score starts at zero', technicalScoreAt(perf, 0) === 0)

const paths = [...read('src/landing/generated/program-trace.svg').matchAll(/class="trace".* d="([^"]+)"/g)]
const tracks = paths.map((m) => buildTrack(m[1]))
check('every drawn path can be walked', tracks.length > 0 && tracks.every(Boolean))
check('every path is skated exactly once', legProgress(perf, 0).size === tracks.length)
check('every path is finished at the end', [...legProgress(perf, perf.duration).values()].every((p) => p === 1))

let widest = 0
let previous = poseAt(perf, tracks, 0)
for (let sec = 0.05; sec <= perf.duration; sec += 0.05) {
  const at = poseAt(perf, tracks, sec)
  widest = Math.max(widest, Math.hypot(at.x - previous.x, at.y - previous.y) / 20)
  previous = at
}
check(`the skater never jumps across the ice (largest step ${widest.toFixed(2)} m in 0.05 s)`, widest < 0.6)
for (const stop of perf.stops) {
  const at = poseAt(perf, tracks, stop.start)
  const studio = skaterPositionAtSec(doc.events, stop.start + 0.001)!
  check(`${stop.name} happens where Studio puts it`, Math.hypot(at.x / 20 - 30 - studio.x, 15 - at.y / 20 - studio.y) < 0.05)
}

const pacing = buildPacing(perf)
check('scroll covers the whole program', pacing.timeAt(0) === 0 && Math.abs(pacing.timeAt(1) - perf.duration) < 1e-6)
let ordered = true
for (let p = 0.001; p <= 1; p += 0.001) ordered &&= pacing.timeAt(p) > pacing.timeAt(p - 0.001)
check('time only moves forwards with the scroll', ordered)

if (failed) {
  console.error(`[ERROR]: ${failed} landing skate check(s) failed`)
  process.exit(1)
}
console.log(`[SUCCESS]: landing-skate-test passed (largest step ${widest.toFixed(2)} m per 0.05 s)`)
