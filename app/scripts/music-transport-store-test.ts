/**
 * Music + transport stores — package load side effects.
 * Run: npx vite-node scripts/music-transport-store-test.ts
 */

import { get } from 'svelte/store'
import { setPackage } from '../src/lib/document/core'
import {
  audioUrl,
  getLoadedAudioMime,
  musicNotice,
} from '../src/lib/document/domains/musicStore'
import { currentTime, isPlaying } from '../src/lib/document/domains/transportStore'
import { workspaceLoadedPackage } from '../src/lib/package/edges'
import { createBlankProgram } from '../src/lib/package/programFactory'

let failed = 0

function check(label: string, cond: boolean) {
  if (!cond) {
    console.error(`[FAIL]: ${label}`)
    failed++
  }
}

async function main() {
  setPackage(
    await workspaceLoadedPackage(createBlankProgram({ title: 'Music transport test' })),
    { checkpointLabel: false },
  )

  check('playhead resets on load', get(currentTime) === 0)
  check('playing resets on load', get(isPlaying) === false)
  const url = get(audioUrl)
  check('placeholder audio gets object url', typeof url === 'string' && url.startsWith('blob:'))
  check('no music notice without missing ref', get(musicNotice) === null)
  check('default mime without typed blob', getLoadedAudioMime() === 'audio/wav')

  setPackage(
    {
      ...(await workspaceLoadedPackage(createBlankProgram({ title: 'Missing music' }))),
      musicMissing: true,
    },
    { checkpointLabel: false },
  )
  check('music missing notice', get(musicNotice)?.includes('not bundled') === true)

  if (failed) {
    console.error(`[ERROR]: ${failed} assertion(s) failed`)
    process.exit(1)
  }
  console.log('[SUCCESS]: music-transport-store-test passed')
}

void main()
