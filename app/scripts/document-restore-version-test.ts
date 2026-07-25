/**
 * restoreProgramVersion — rehydrates audio like setPackage (not program-only).
 * Run: npx vite-node scripts/document-restore-version-test.ts
 */

import { get } from 'svelte/store'
import { audioUrl } from '../src/lib/document/domains/musicStore'
import { loaded, program, restoreProgramVersion, setPackage } from '../src/lib/document/core'
import { workspaceLoadedPackage } from '../src/lib/package/edges'
import { createBlankProgram } from '../src/lib/package/programFactory'
import type { ProgramDocument } from '../src/lib/types'

let failed = 0

function check(label: string, cond: boolean) {
  if (!cond) {
    console.error(`[FAIL]: ${label}`)
    failed++
  }
}

function withAudioRef(doc: ProgramDocument, audioRef: string): ProgramDocument {
  return {
    ...doc,
    music: {
      ...doc.music,
      audioRef,
      sourceLabel: 'test-track',
    },
  }
}

async function main() {
  const docWithAudio = withAudioRef(
    createBlankProgram({ title: 'With music', durationSec: 90 }),
    'sha256:aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',
  )
  const docWithoutAudio = createBlankProgram({ title: 'Without music', durationSec: 90 })

  const blob = new Blob([new Uint8Array([1, 2, 3, 4])], { type: 'audio/wav' })
  const pkgWithAudio = {
    ...(await workspaceLoadedPackage(docWithAudio)),
    audioBlob: blob,
    musicMissing: false,
  }

  setPackage(pkgWithAudio, { checkpointLabel: false })
  const urlWithAudio = get(audioUrl)
  check('setPackage wires audio url', urlWithAudio != null)

  await restoreProgramVersion(docWithoutAudio)
  check('restore updates program title', get(program)?.meta?.title === 'Without music')
  check('restore clears audio url when version has no audioRef', get(audioUrl) === null)
  check('restore clears loaded audio blob', get(loaded)?.audioBlob == null)

  await restoreProgramVersion(docWithAudio)
  check('restore program audioRef', get(program)?.music.audioRef === docWithAudio.music.audioRef)
  check('restore wires audio url for referenced track', get(audioUrl) != null)
  check('restore sets loaded audio blob', get(loaded)?.audioBlob != null)

  if (failed) {
    console.error(`[ERROR]: ${failed} assertion(s) failed`)
    process.exit(1)
  }
  console.log('[SUCCESS]: document-restore-version-test passed')
}

void main()
