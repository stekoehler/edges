/** Element placement on the rink — type inference + bounds. */

import type { Point, ProgramEvent } from '../types'

export type BuilderMode = 'jump' | 'spin' | 'step'

export interface PlacementPayload {
  code: string
  mode: BuilderMode
}

const RINK_X = 30
const RINK_Y = 15

export function clampToRink(pos: Point): Point {
  return {
    x: Math.round(Math.max(-RINK_X, Math.min(RINK_X, pos.x)) * 10) / 10,
    y: Math.round(Math.max(-RINK_Y, Math.min(RINK_Y, pos.y)) * 10) / 10,
  }
}

export function inferEventFromPlacement(
  code: string,
  mode: BuilderMode,
): Pick<ProgramEvent, 'kind' | 'element' | 'label'> {
  if (mode === 'spin') {
    return {
      kind: 'element',
      label: code,
      element: { code, type: 'spin' },
    }
  }
  if (mode === 'jump') {
    const type = code.includes('+') ? 'jump_combo' : 'jump'
    return {
      kind: 'element',
      label: code,
      element: { code, type },
    }
  }
  if (/^(StSq|ChSq|Cho)\d/.test(code)) {
    return {
      kind: 'element',
      label: code,
      element: { code, type: 'step_sequence' },
    }
  }
  return {
    kind: 'step',
    label: code,
  }
}

export function nextEventId(events: ProgramEvent[]): string {
  let max = 0
  for (const e of events) {
    const m = /^e(\d+)$/.exec(e.id)
    if (m) max = Math.max(max, Number(m[1]))
  }
  return `e${max + 1}`
}

export const PLACEMENT_MIME = 'application/x-edges-placement'

export function encodePlacementPayload(p: PlacementPayload): string {
  return JSON.stringify(p)
}

export function decodePlacementPayload(raw: string): PlacementPayload | null {
  try {
    const p = JSON.parse(raw) as PlacementPayload
    if (p?.code && p?.mode) return p
  } catch {
    /* ignore */
  }
  return null
}
