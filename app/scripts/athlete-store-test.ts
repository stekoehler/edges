/**
 * Athlete domain — profile set + roster toggle round-trip.
 * Run: npx vite-node scripts/athlete-store-test.ts
 */

import { get } from 'svelte/store'
import {
  athleteProfile,
  ensureAthleteProfile,
  importAthleteProfile,
  setAthleteProfile,
  toggleRosterKnown,
} from '../src/lib/document/domains/athleteStore'
import { grantConsent } from '../src/lib/governance/consent'
import { ATHLETE_PROFILE_STORAGE_KEY } from '../src/lib/preferences/athletePrefs'
import type { AthleteProfile } from '../src/lib/types-athlete'

let failed = 0

function check(label: string, cond: boolean) {
  if (!cond) {
    console.error(`[FAIL]: ${label}`)
    failed++
  }
}

function minimalProfile(overrides: Partial<AthleteProfile> = {}): AthleteProfile {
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
    ...overrides,
  }
}

async function main() {
  athleteProfile.set(null)
  setAthleteProfile(grantConsent(minimalProfile()))

  const base = get(athleteProfile)
  check('profile loaded', base?.label === 'Test skater')

  toggleRosterKnown('jumps', '2A', 0.75)
  const after = get(athleteProfile)
  const jump = after?.roster.jumps.find((e) => e.code === '2A')
  check('roster toggle adds jump', jump?.code === '2A')
  check('roster toggle sets success rate', jump?.successRate === 0.75)

  const packAthlete = grantConsent(
    minimalProfile({ athleteId: 'pack-skater', label: 'Pack skater' }),
  )
  const localAthlete = grantConsent(
    minimalProfile({ athleteId: 'local-skater', label: 'Local skater' }),
  )
  importAthleteProfile(packAthlete)
  try {
    localStorage.setItem(ATHLETE_PROFILE_STORAGE_KEY, JSON.stringify(localAthlete))
  } catch {
    /* headless env may omit localStorage */
  }
  const ensured = await ensureAthleteProfile()
  check('ensure keeps in-memory pack athlete over stale localStorage', ensured?.athleteId === 'pack-skater')
  check('ensure does not revert athlete store', get(athleteProfile)?.athleteId === 'pack-skater')

  if (failed) {
    console.error(`[ERROR]: ${failed} assertion(s) failed`)
    process.exit(1)
  }
  console.log('[SUCCESS]: athlete-store-test passed')
}

void main()
