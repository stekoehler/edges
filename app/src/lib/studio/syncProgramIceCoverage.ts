/** Recompute planned ice coverage analytics on the program document. */

import { get } from 'svelte/store'

import { program, updateProgram } from '../document/core'
import { glideSpeedMps } from '../document/domains/athleteStore'
import { buildIceCoverageSnapshot, computeIceCoverage } from './iceCoverage'

export function syncProgramIceCoverage(): void {
  const doc = get(program)
  if (!doc) return
  const result = doc.events.length
    ? computeIceCoverage(doc.events, { speedMps: get(glideSpeedMps) })
    : null
  updateProgram(
    (d) => ({
      ...d,
      meta: {
        ...d.meta,
        analytics: result
          ? { ...d.meta?.analytics, iceCoverage: buildIceCoverageSnapshot(result) }
          : { ...d.meta?.analytics, iceCoverage: undefined },
      },
    }),
    { recordHistory: false },
  )
}
