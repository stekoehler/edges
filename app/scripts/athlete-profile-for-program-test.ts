/**
 * resolveAthleteProfileForProgram must resolve the PCS/library-stamp athlete by the specific
 * program's own meta.athleteId, never by whatever profile happens to be cached globally.
 *
 * Regression for the 2026-08-03 bug: this resolver read the legacy single-slot localStorage key
 * directly instead of the per-athlete-id dictionary — after the athleteStore.ts rewrite stopped
 * writing to that legacy key, it went stale, so a program's library/PCS stamp could show a
 * different (or no) athlete than the one actually linked to it.
 *
 * Run: npx vite-node scripts/athlete-profile-for-program-test.ts
 */

import { resolveAthleteProfileForProgram } from '../src/lib/studio/athleteProfileForProgram'
import { saveAthleteProfileById } from '../src/lib/preferences/athletePrefs'
import type { AthleteProfile } from '../src/lib/types-athlete'
import type { ProgramDocument } from '../src/lib/types'

// Node's vite-node runtime has no working localStorage (Node's own built-in throws without
// --localstorage-file, silently swallowed by athletePrefs.ts's try/catch) — this dictionary is
// genuinely localStorage-backed, so give the test a real in-memory Storage to round-trip against.
if (typeof globalThis.localStorage === 'undefined' || !globalThis.localStorage) {
  const backing = new Map<string, string>()
  globalThis.localStorage = {
    getItem: (k: string) => (backing.has(k) ? (backing.get(k) as string) : null),
    setItem: (k: string, v: string) => {
      backing.set(k, v)
    },
    removeItem: (k: string) => {
      backing.delete(k)
    },
    clear: () => backing.clear(),
    key: (i: number) => Array.from(backing.keys())[i] ?? null,
    get length() {
      return backing.size
    },
  } as Storage
}

let failed = 0

function check(label: string, cond: boolean) {
  if (!cond) {
    console.error(`[FAIL]: ${label}`)
    failed++
  }
}

function athlete(athleteId: string, label: string): AthleteProfile {
  return {
    athleteId,
    label,
    discipline: 'singles',
    roster: { jumps: [], spins: [], steps: [] },
    provenance: { consent: { status: 'granted', attestedAt: '2026-01-01T00:00:00.000Z' } },
  }
}

function program(athleteId: string | undefined): ProgramDocument {
  return {
    formatVersion: '1',
    meta: { title: 'p', athleteId },
    events: [],
  }
}

saveAthleteProfileById(athlete('athlete-a', 'Athlete A'))
saveAthleteProfileById(athlete('athlete-b', 'Athlete B'))

check(
  "resolves program A's own linked athlete, not B's",
  resolveAthleteProfileForProgram(program('athlete-a'))?.athleteId === 'athlete-a',
)
check(
  "resolves program B's own linked athlete, not A's",
  resolveAthleteProfileForProgram(program('athlete-b'))?.athleteId === 'athlete-b',
)
check(
  'a program with no linked athlete resolves to none (never a leaked cached one)',
  resolveAthleteProfileForProgram(program(undefined)) === null,
)
check(
  'an athleteId with no dictionary entry resolves to none',
  resolveAthleteProfileForProgram(program('athlete-unknown')) === null,
)

if (failed) {
  console.error(`[ERROR]: ${failed} athlete-profile-for-program test(s) failed`)
  process.exit(1)
}

console.log('[OK]: athlete-profile-for-program tests passed')
