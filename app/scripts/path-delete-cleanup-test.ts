/**
 * Path cleanup when an element is deleted.
 * Run: npx vite-node scripts/path-delete-cleanup-test.ts
 */

import { get } from 'svelte/store'
import { setPackage } from '../src/lib/document/core'
import { deleteEvent } from '../src/lib/document/domains/eventStore'
import { normalizePathStorage } from '../src/lib/studio/pathDraw'
import { pathConnectorClips } from '../src/lib/studio/pathTimeline'
import { workspaceLoadedPackage } from '../src/lib/package/edges'
import { createBlankProgram } from '../src/lib/package/programFactory'
import { program } from '../src/lib/store'
import type { CubicSegment, ProgramEvent } from '../src/lib/types'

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
    time: { startSec: start, durationSec: 1 },
    entry: { pos: { x, y } },
    exit: { pos: { x, y } },
    element: { code: id, type: 'step_turn' },
  }
}

async function main() {
  await setPackage(
    await workspaceLoadedPackage(
      createBlankProgram({ title: 'Path delete cleanup test', durationSec: 180 }),
    ),
    { checkpointLabel: false },
  )

  const tw = step('tw', 40, 0, 0)
  const ch = step('ch', 43, 5, 0)
  const mo = step('mo', 46, 10, 0)
  const chain: CubicSegment[] = [
    { p0: { x: 0, y: 0 }, p1: { x: 2, y: 1 }, p2: { x: 3, y: 1 }, p3: { x: 5, y: 0 } },
    { p0: { x: 5, y: 0 }, p1: { x: 7, y: 1 }, p2: { x: 8, y: 1 }, p3: { x: 10, y: 0 } },
  ]
  tw.pathCurve = { kind: 'bezier', segments: chain }

  const seeded = normalizePathStorage([tw, ch, mo])
  program.set({ ...get(program)!, events: seeded })

  deleteEvent('ch')

  const doc = get(program)!
  assert('middle element removed', !doc.events.some((e) => e.id === 'ch'))
  assert(
    'predecessor leg to deleted target cleared',
    !doc.events.find((e) => e.id === 'tw')?.pathCurve?.segments?.length,
  )
  assert(
    'successor has no stored leg from deleted owner',
    !doc.events.find((e) => e.id === 'mo')?.pathCurve?.segments?.length,
  )

  const clips = pathConnectorClips(doc.events, 5.5)
  assert(
    'no timeline clips reference deleted element',
    !clips.some((c) => c.targetEventId === 'ch' || c.ownerEventId === 'ch'),
  )
  assert(
    'no orphan clip from tw to mo after middle delete',
    !clips.some((c) => c.ownerEventId === 'tw' && c.targetEventId === 'mo'),
  )

  // Incoming-only: leg stored on predecessor, delete the target.
  const a = step('a', 50, 0, 0)
  const b = step('b', 52, 5, 0)
  a.pathCurve = {
    kind: 'bezier',
    segments: [
      { p0: { x: 0, y: 0 }, p1: { x: 2, y: 0 }, p2: { x: 4, y: 0 }, p3: { x: 5, y: 0 } },
    ],
  }
  program.set({ ...get(program)!, events: [a, b] })

  deleteEvent('b')
  const afterTargetDelete = get(program)!
  assert(
    'incoming leg cleared when target deleted',
    !afterTargetDelete.events.find((e) => e.id === 'a')?.pathCurve?.segments?.length,
  )

  // Legacy chain: Tw stores Tw→Ch→Mo before normalization.
  const twLegacy = step('tw-legacy', 60, 0, 0)
  const chLegacy = step('ch-legacy', 62, 5, 0)
  const moLegacy = step('mo-legacy', 64, 10, 0)
  twLegacy.pathCurve = { kind: 'bezier', segments: chain }
  program.set({ ...get(program)!, events: [twLegacy, chLegacy, moLegacy] })

  deleteEvent('ch-legacy')
  const legacyDoc = get(program)!
  assert(
    'legacy chain clears all legs touching deleted middle',
    !legacyDoc.events.find((e) => e.id === 'tw-legacy')?.pathCurve?.segments?.length,
  )
  assert(
    'legacy chain does not leave successor leg on predecessor',
    !legacyDoc.events.find((e) => e.id === 'mo-legacy')?.pathCurve?.segments?.length,
  )

  if (failed) {
    console.error(`[ERROR]: ${failed} path delete cleanup test(s) failed`)
    process.exit(1)
  }
  console.log('[SUCCESS]: path-delete-cleanup-test passed')
}

void main()
