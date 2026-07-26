import { resolvePathDrawRoles } from '../src/lib/studio/pathDrawAnchor'
import type { ProgramEvent } from '../src/lib/types'

let failed = 0

function assert(label: string, cond: boolean) {
  if (!cond) {
    console.error(`[FAIL]: ${label}`)
    failed++
  }
}

function step(id: string, start: number, dur: number): ProgramEvent {
  return {
    id,
    kind: 'step',
    label: id,
    time: { startSec: start, durationSec: dur },
    entry: { pos: { x: 0, y: 0 } },
    exit: { pos: { x: 0, y: 0 } },
  }
}

const pred = step('pred', 0, 1.2)
const newest = step('newest', 1.5, 1.2)
const events = [pred, newest]

// Editing path on newest while storage owner is pred — target must be newest
const editRoles = resolvePathDrawRoles(events, 'newest', 'newest')
assert('unsnapped edit on newest → target is newest', editRoles.targetId === 'newest')
assert('unsnapped edit on newest → anchor is pred', editRoles.anchorId === 'pred')

// Snapped to pred while armed on newest
const snappedRoles = resolvePathDrawRoles(events, 'newest', 'pred')
assert('snapped pred→newest → target is newest', snappedRoles.targetId === 'newest')
assert('snapped pred→newest → anchor is pred', snappedRoles.anchorId === 'pred')

// Armed on pred (older) — target still newest when snapped to pred
const armedOld = resolvePathDrawRoles(events, 'pred', 'pred')
assert('armed on pred unsnapped → target is newest', armedOld.targetId === 'newest')
assert('armed on pred unsnapped → anchor is pred', armedOld.anchorId === 'pred')

if (failed) {
  console.error(`[ERROR]: ${failed} path draw roles test(s) failed`)
  process.exit(1)
}

console.log('[SUCCESS]: path-draw-roles-test passed')
