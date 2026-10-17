/**
 * Path draw store — session arm/cancel and placement arm hook.
 * Run: npx vite-node scripts/path-draw-store-test.ts
 */

import { get } from 'svelte/store'
import { setPackage, updateProgram } from '../src/lib/document/core'
import { beginPlacementGhost } from '../src/lib/document/domains/placementStore'
import {
  beginPathDrawSession,
  clearPathDrawDraft,
  draftPathDrawPoint,
  cancelPathDrawSession,
  clearPathDrawState,
  disarmPathDrawSession,
  drawMode,
  pathDrawSession,
  pathDrawSessionCanSave,
  savePathDrawSession,
  undoPathDrawPoint,
} from '../src/lib/document/domains/pathDrawStore'
import { setStudioConfig } from '../src/lib/studio/studioConfig'
import { workspaceLoadedPackage } from '../src/lib/package/edges'
import { createBlankProgram } from '../src/lib/package/programFactory'
import { program } from '../src/lib/store'
import type { CubicSegment, ProgramEvent } from '../src/lib/types'

let failed = 0

function check(label: string, cond: boolean) {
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
  setPackage(
    await workspaceLoadedPackage(createBlankProgram({ title: 'Path draw test', durationSec: 180 })),
    { checkpointLabel: false },
  )

  updateProgram(
    (doc) => ({
      ...doc,
      events: [
        {
          id: 'e1',
          kind: 'element',
          label: '2A',
          time: { startSec: 10, durationSec: 1.6 },
          element: { code: '2A', type: 'jump' },
          entry: { pos: { x: 0.2, y: 0.5 } },
          exit: { pos: { x: 0.2, y: 0.5 } },
        },
      ],
    }),
    { recordHistory: false },
  )

  beginPathDrawSession('e1')
  check('draw mode armed', get(drawMode) === true)
  check('path session started', get(pathDrawSession)?.eventId === 'e1')

  beginPlacementGhost({ code: '2A', mode: 'jump' })
  check('placement arm cancels draw mode', get(drawMode) === false)
  check('placement arm clears path session', get(pathDrawSession) === null)

  beginPathDrawSession('e1')
  cancelPathDrawSession()
  check('cancel clears draw mode', get(drawMode) === false)
  check('cancel clears path session', get(pathDrawSession) === null)

  beginPathDrawSession('e1')
  clearPathDrawState()
  check('clearPathDrawState drops UI only', get(pathDrawSession) === null)
  check('program still loaded', get(program)?.events.length === 1)

  const tw = step('tw', 40, 0, 0)
  const ch = step('ch', 43, 5, 0)
  const leg: CubicSegment = {
    p0: { x: 0, y: 0 },
    p1: { x: 2, y: 1 },
    p2: { x: 3, y: 1 },
    p3: { x: 5, y: 0 },
  }
  tw.pathCurve = { kind: 'bezier', segments: [leg] }

  updateProgram(
    (doc) => ({
      ...doc,
      events: [tw, ch],
    }),
    { recordHistory: false },
  )
  check('committed path survives repair', (get(program)?.events[0]?.pathCurve?.segments?.length ?? 0) > 0)

  beginPathDrawSession('tw')
  check('path owner with committed path infers edit mode', get(pathDrawSession)?.editing === true)
  check('existing path loads into draft', (get(pathDrawSession)?.draftSegments.length ?? 0) > 0)
  clearPathDrawState()

  beginPathDrawSession('tw', { edit: false })
  const forcedFresh = get(pathDrawSession)
  if (forcedFresh) {
    pathDrawSession.set({ ...forcedFresh, editing: false, draftSegments: [] })
  }
  savePathDrawSession()
  check('empty fresh-draw save keeps committed path', (get(program)?.events[0]?.pathCurve?.segments?.length ?? 0) > 0)

  beginPathDrawSession('tw', { edit: true })
  while ((get(pathDrawSession)?.draftSegments.length ?? 0) > 0) {
    undoPathDrawPoint()
  }
  savePathDrawSession()
  check('edit session save with empty draft clears path', get(program)?.events[0]?.pathCurve == null)

  tw.pathCurve = { kind: 'bezier', segments: [leg] }
  updateProgram((doc) => ({ ...doc, events: [tw, ch] }), { recordHistory: false })

  // Redraw: empty the preloaded leg, draw a different route to the same target, save.
  beginPathDrawSession('tw', { edit: true })
  clearPathDrawDraft()
  check('redraw empties the draft', get(pathDrawSession)?.draftSegments.length === 0)
  check('redraw keeps edit session', get(pathDrawSession)?.editing === true)
  draftPathDrawPoint({ x: 2.5, y: 4 })
  draftPathDrawPoint({ x: 5, y: 0 })
  savePathDrawSession()
  const redrawn = get(program)?.events.find((e) => e.id === 'tw')?.pathCurve?.segments ?? []
  check('redrawn leg replaces old geometry', redrawn.length > 0 && redrawn.some((sg) => Math.abs(sg.p3.y - 4) < 0.5 || Math.abs(sg.p1.y - 1) > 0.01))
  check('redrawn leg still ends at target', redrawn.length > 0 && Math.hypot(redrawn[redrawn.length - 1].p3.x - 5, redrawn[redrawn.length - 1].p3.y) < 0.1)
  tw.pathCurve = { kind: 'bezier', segments: [leg] }
  updateProgram((doc) => ({ ...doc, events: [tw, ch] }), { recordHistory: false })

  setStudioConfig({ autoSavePaths: true })
  beginPathDrawSession('tw', { edit: true })
  check('tryAutoSave with draft returns true', pathDrawSessionCanSave(get(pathDrawSession)))
  check('disarm auto-save returns saved', disarmPathDrawSession() === 'saved')
  check('disarm auto-save keeps committed path', (get(program)?.events[0]?.pathCurve?.segments?.length ?? 0) > 0)

  setStudioConfig({ autoSavePaths: false })
  beginPathDrawSession('tw', { edit: true })
  pathDrawSession.update((s) =>
    s ? { ...s, draftSegments: s.draftSegments.slice(0, -1) } : s,
  )
  check('disarm without auto-save returns cancelled', disarmPathDrawSession() === 'cancelled')
  check('disarm without auto-save restores snapshot', (get(program)?.events[0]?.pathCurve?.segments?.length ?? 0) === 1)

  check('disarm when idle returns idle', disarmPathDrawSession() === 'idle')

  if (failed) {
    console.error(`[ERROR]: ${failed} assertion(s) failed`)
    process.exit(1)
  }
  console.log('[SUCCESS]: path-draw-store-test passed')
}

void main()
