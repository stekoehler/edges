/**
 * Importing a `.edges-settings` bundle must never attach its athlete profile to whatever
 * program happens to be open — it only has an opinion about coach-local prefs, not which
 * program on screen belongs to which athlete. Regression for the same leak class as
 * athlete-profile-for-program-test.ts and the per-athlete-id store fix, found while auditing
 * every remaining direct/legacy touch of the athlete-identity subsystem.
 *
 * Run: npx vite-node scripts/coach-settings-athlete-scope-test.ts
 */

import './testSupport/localStoragePolyfill.mjs'
import { get } from 'svelte/store'
import { setPackage, updateProgram } from '../src/lib/document/core'
import { athleteProfile } from '../src/lib/document/domains/athleteStore'
import { applyCoachLocalSnapshot, collectCoachLocalSnapshot } from '../src/lib/preferences/coachLocalSections'
import { loadAthleteProfileById, saveAthleteProfileById } from '../src/lib/preferences/athletePrefs'
import { workspaceLoadedPackage } from '../src/lib/package/edges'
import { createBlankProgram } from '../src/lib/package/programFactory'
import { program } from '../src/lib/store'
import type { AthleteProfile } from '../src/lib/types-athlete'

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

async function main() {
  const athleteA = athlete('scope-athlete-a', 'Athlete A')
  const athleteB = athlete('scope-athlete-b', 'Athlete B')
  saveAthleteProfileById(athleteA)

  // Program A is open and linked to athlete A, matching the state of any real Studio session.
  setPackage(
    await workspaceLoadedPackage(
      createBlankProgram({ title: 'Scope test', durationSec: 180, athleteId: athleteA.athleteId }),
    ),
    { checkpointLabel: false },
  )
  updateProgram((doc) => ({ ...doc, meta: { ...doc.meta, athleteId: athleteA.athleteId } }))

  check('program A starts linked to athlete A', get(program)?.meta?.athleteId === athleteA.athleteId)
  check('active profile starts as athlete A', get(athleteProfile)?.athleteId === athleteA.athleteId)

  // Import a settings bundle whose athleteProfile section is athlete B — as if restoring a
  // backup made on a different machine/session, while program A is still the one on screen.
  const snapshot = collectCoachLocalSnapshot()
  applyCoachLocalSnapshot({ ...snapshot, athleteProfile: athleteB })

  check(
    "program A's own athleteId is untouched by the import",
    get(program)?.meta?.athleteId === athleteA.athleteId,
  )
  check(
    'the active in-memory profile is still athlete A, not silently swapped to B',
    get(athleteProfile)?.athleteId === athleteA.athleteId,
  )
  check(
    "athlete B is persisted in the dictionary (so a program that's actually B's resolves later)",
    loadAthleteProfileById(athleteB.athleteId)?.athleteId === athleteB.athleteId,
  )

  // A settings bundle with no athlete profile at all (exported from a session with none active)
  // must be a pure no-op here too — nothing to legitimately clear from an unrelated program.
  applyCoachLocalSnapshot({ ...snapshot, athleteProfile: null })
  check(
    'importing a null athleteProfile section leaves the open program untouched',
    get(program)?.meta?.athleteId === athleteA.athleteId,
  )
  check(
    'importing a null athleteProfile section leaves the active profile untouched',
    get(athleteProfile)?.athleteId === athleteA.athleteId,
  )

  if (failed) {
    console.error(`[ERROR]: ${failed} coach-settings-athlete-scope test(s) failed`)
    process.exit(1)
  }

  console.log('[OK]: coach-settings-athlete-scope tests passed')
}

main()
