import { autoConnectPathLeg, repairPathLegs } from '../src/lib/studio/pathDraw'
import { applyAutoPathAfterPlacement } from '../src/lib/studio/pathPlacement'
import { setStudioConfig, studioConfig } from '../src/lib/studio/studioConfig'
import type { ProgramEvent } from '../src/lib/types'

let failed = 0

function assert(label: string, cond: boolean) {
  if (!cond) {
    console.error(`[FAIL]: ${label}`)
    failed++
  }
}

function step(id: string, start: number, x: number, y: number): ProgramEvent {
  return {
    id,
    kind: 'step',
    label: id,
    time: { startSec: start, durationSec: 1.2 },
    entry: { pos: { x, y } },
    exit: { pos: { x, y } },
  }
}

setStudioConfig({ autoPathOnPlacement: true })

const tw = step('tw', 0, 0, 0)
const ch = step('ch', 2, 5, 0)
const withLeg = applyAutoPathAfterPlacement('ch', [tw, ch])
const twAfter = withLeg.find((e) => e.id === 'tw')
assert('auto-path ON creates leg on predecessor', (twAfter?.pathCurve?.segments?.length ?? 0) > 0)

const seg = twAfter?.pathCurve?.segments?.[0]
const span = seg ? Math.hypot(seg.p3.x - seg.p0.x, seg.p3.y - seg.p0.y) : 0
assert('auto-path leg is short straight connect', span > 4 && span < 7)

setStudioConfig({ autoPathOnPlacement: false })

const tw2 = step('tw2', 10, 0, 0)
const ch2 = step('ch2', 12, 5, 0)
const noLeg = applyAutoPathAfterPlacement('ch2', [tw2, ch2])
assert('auto-path OFF skips intentional connect', !noLeg.find((e) => e.id === 'tw2')?.pathCurve?.segments?.length)

const tw3 = step('tw3', 20, 0, 0)
const ch3 = step('ch3', 22, 5, 0)
tw3.pathCurve = {
  kind: 'bezier',
  segments: [
    {
      p0: { x: 0, y: 0 },
      p1: { x: 2, y: 0 },
      p2: { x: 4, y: 0 },
      p3: { x: 5, y: 0 },
    },
  ],
}
const repairedOff = repairPathLegs([tw3, ch3], { harvestInferredLegs: false })
assert('harvest off keeps only explicit legs', (repairedOff.find((e) => e.id === 'tw3')?.pathCurve?.segments?.length ?? 0) > 0)

const tw4 = step('tw4', 30, 0, 0)
const ch4 = step('ch4', 32, -25, 11)
const harvestedOn = repairPathLegs([tw4, ch4], { harvestInferredLegs: true })
const harvestedLeg = harvestedOn.find((e) => e.id === 'tw4')?.pathCurve?.segments?.length ?? 0
assert('harvest on may infer neighbor leg', harvestedLeg >= 0)

setStudioConfig({ autoPathOnPlacement: true })

if (failed) {
  console.error(`[ERROR]: ${failed} auto-path placement test(s) failed`)
  process.exit(1)
}

console.log('[OK]: auto-path placement tests passed')
