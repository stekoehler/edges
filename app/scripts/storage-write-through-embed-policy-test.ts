/**
 * packAndWriteProgramToBoundFile must honor the file binding's own embedAthlete policy,
 * symmetric to how it already honors embedAudio — it previously hardcoded embedAthlete:
 * false unconditionally, so a file that arrived with a bundled athlete.json silently lost
 * the embedded profile on the very first autosave after opening.
 * Run: npx vite-node scripts/storage-write-through-embed-policy-test.ts
 */
import './testSupport/localStoragePolyfill.mjs'
import {
  _resetFileBindingsDbForTests,
  _setTestFileBindings,
  createFileBinding,
  saveFileBinding,
} from '../src/lib/document/storage/fileBindings'
import { createInMemoryFileHandle } from '../src/lib/document/storage/nativeFile'
import { documentStorage } from '../src/lib/document/storage/browser'
import { unpackPackage } from '../src/lib/package/edges'
import { saveAthleteProfileById } from '../src/lib/preferences/athletePrefs'
import { normalizeAthleteProfile } from '../src/lib/types-athlete'
import type { ProgramDocument } from '../src/lib/types'

let failed = 0
function check(label: string, cond: boolean) {
  if (!cond) {
    console.error(`[FAIL]: ${label}`)
    failed++
  }
}

const athlete = normalizeAthleteProfile({
  athleteId: 'ath-embed-policy',
  label: 'Embed Policy Test Skater',
  discipline: 'singles',
  isuCategory: 'junior',
  roster: { jumps: [], spins: [], steps: [] },
})
saveAthleteProfileById(athlete)

function makeDoc(): ProgramDocument {
  return {
    formatVersion: '0.4',
    discipline: 'singles',
    segment: 'short',
    documentId: 'doc-embed-policy',
    meta: { athleteId: athlete.athleteId },
    rink: { standard: 'isu', units: 'm', origin: 'center' },
    music: { durationSec: 150 },
    events: [],
  }
}

_setTestFileBindings(new Map())

const handle = createInMemoryFileHandle('embed-policy-test.edges')
const binding = createFileBinding('doc-embed-policy', handle, 'embed-policy-test.edges', {
  embedAudio: false,
  embedAthlete: true,
})
await saveFileBinding(binding)

await documentStorage.writeProgramToBoundFile(makeDoc())

const written = new Uint8Array(await (await handle.getFile()).arrayBuffer())
const unpacked = await unpackPackage(written)

check(
  'a file bound with embedAthlete:true re-embeds the athlete profile on write-through',
  unpacked.athleteProfile?.athleteId === athlete.athleteId,
)
check(
  'manifest records the embedded athlete',
  unpacked.manifest.athlete?.athleteId === athlete.athleteId,
)

_resetFileBindingsDbForTests()

if (failed) {
  console.error(`[ERROR]: ${failed} assertion(s) failed`)
  process.exit(1)
}
console.log('[SUCCESS]: storage-write-through-embed-policy-test passed')
