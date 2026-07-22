/**
 * Athlete domain — profile set + roster toggle round-trip.
 * Run: npx vite-node scripts/athlete-store-test.ts
 */

import { get } from 'svelte/store'
import {
  athleteProfile,
  setAthleteProfile,
  toggleRosterKnown,
} from '../src/lib/document/domains/athleteStore'
import { grantConsent } from '../src/lib/governance/consent'
import type { AthleteProfile } from '../src/lib/types-athlete'

let failed = 0

function check(label: string, cond: boolean) {
  if (!cond) {
    console.error(`[FAIL]: ${label}`)
    failed++
  }
}

function minimalProfile(): AthleteProfile {
  return {
    athleteId: 'test-athlete',
    label: 'Test skater',
    discipline: 'singles',
    roster: {
      jumps: [],
      spins: [],
      steps: [],
    },
    provenance: {
      consent: { status: 'granted', attestedAt: '2026-01-01T00:00:00.000Z' },
    },
  }
}

function main() {
  athleteProfile.set(null)
  setAthleteProfile(grantConsent(minimalProfile()))

  const base = get(athleteProfile)
  check('profile loaded', base?.label === 'Test skater')

  toggleRosterKnown('jumps', '2A', 0.75)
  const after = get(athleteProfile)
  const jump = after?.roster.jumps.find((e) => e.code === '2A')
  check('roster toggle adds jump', jump?.code === '2A')
  check('roster toggle sets success rate', jump?.successRate === 0.75)

  if (failed) {
    console.error(`[ERROR]: ${failed} assertion(s) failed`)
    process.exit(1)
  }
  console.log('[SUCCESS]: athlete-store-test passed')
}

main()
