import { planGlideRefitForSavedLeg } from '../src/lib/studio/pathGlideRefit'
import type { ProgramEvent } from '../src/lib/types'

let failed = 0

function assert(label: string, cond: boolean) {
  if (!cond) {
    console.error(`[FAIL]: ${label}`)
    failed++
  }
}

function step(id: string, start: number, dur: number, x: number, y: number): ProgramEvent {
  return {
    id,
    kind: 'step',
    label: id,
    time: { startSec: start, durationSec: dur },
    entry: { pos: { x, y } },
    exit: { pos: { x, y } },
  }
}

const tw = step('tw', 0, 1.2, 0, 0)
const ch = step('ch', 1.5, 1.2, 8, 0)
tw.pathCurve = {
  kind: 'bezier',
  segments: [
    {
      p0: { x: 0, y: 0 },
      p1: { x: 3, y: 0 },
      p2: { x: 6, y: 0 },
      p3: { x: 8, y: 0 },
    },
  ],
}

const plan = planGlideRefitForSavedLeg([tw, ch], 'tw', 'tw', 'ch', 5.5)
assert('gap too small yields refit plan', plan != null && plan.targetEventId === 'ch')
assert('refit pushes target past predecessor end', (plan?.requiredStartSec ?? 0) > 1.5)

const roomy = step('ch2', 8, 1.2, 8, 0)
const noPlan = planGlideRefitForSavedLeg([tw, roomy], 'tw', 'tw', 'ch2', 5.5)
assert('adequate gap needs no refit', noPlan == null)

if (failed) {
  console.error(`[ERROR]: ${failed} path glide refit test(s) failed`)
  process.exit(1)
}

console.log('[OK]: path glide refit tests passed')
