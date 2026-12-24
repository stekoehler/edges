/** Short-program spins that must end in different basic positions — Rule 611 4.c)–e). */

import type { RequirementsProfile } from '../../data/registry'
import type { Finding } from '../../types'
import { matchSpinCodes, spinPosition } from '../complianceHelpers'

const POSITION_NAMES: Record<string, string> = { C: 'camel', S: 'sit', L: 'layback', U: 'upright' }

export function evaluateSpinPositions(codes: string[], profile: RequirementsProfile): Finding[] {
  const ids = profile.spins?.differentPositions ?? []
  const spins = ids.flatMap((id) => {
    const match = profile.spins?.requirements?.find((r) => r.id === id)?.match
    const code = match && codes.find((c) => matchSpinCodes([c], match))
    return code ? [code] : []
  })
  if (ids.length === 0 || spins.length < ids.length) return []

  const positions = spins.map(spinPosition)
  if (new Set(positions).size === positions.length) {
    return [{ status: 'PASS', message: `${spins.join(' and ')} end in different positions.`, source: 'base' }]
  }
  const name = POSITION_NAMES[positions[0] ?? ''] ?? 'same'
  return [
    {
      status: 'FAIL',
      message: `${spins.join(' and ')} are both ${name} spins — each needs a different position; the later one will not count.`,
      source: 'base',
    },
  ]
}
