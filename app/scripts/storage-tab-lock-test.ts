/**
 * One editing tab at a time: the tab that was there first keeps editing, and closing it frees the
 * next one. Run: npx vite-node scripts/storage-tab-lock-test.ts
 */
import './testSupport/webLocksPolyfill.mjs'
import { initTabLock } from '../src/lib/document/storage/tabLock'

let failed = 0
function check(label: string, cond: boolean) {
  if (cond) return
  console.error(`[FAIL]: ${label}`)
  failed++
}

const settle = () => new Promise((resolve) => setTimeout(resolve, 40))

function openTab() {
  const events: boolean[] = []
  const handle = initTabLock((blocked) => events.push(blocked))
  return { events, handle }
}

async function main() {
  // Ran many times because the old guard compared random ids: the newcomer won about half the time.
  for (let round = 0; round < 8; round++) {
    const first = openTab()
    await settle()
    const second = openTab()
    const third = openTab()
    await settle()
    check(`round ${round}: the first tab is never blocked`, first.events.length === 0)
    check(`round ${round}: the second tab is blocked`, second.events.join() === 'true')
    check(`round ${round}: the third tab is blocked`, third.events.join() === 'true')

    first.handle?.close()
    await settle()
    check(`round ${round}: closing the first tab frees the second`, second.events.join() === 'true,false')
    check(`round ${round}: but not the third`, third.events.join() === 'true')

    // Closing a tab that was only waiting must not disturb the queue.
    third.handle?.close()
    second.handle?.close()
    await settle()
    const fresh = openTab()
    await settle()
    check(`round ${round}: with all closed, a new tab edits straight away`, fresh.events.length === 0)
    fresh.handle?.close()
    await settle()
  }

  if (failed) {
    console.error(`[ERROR]: ${failed} assertion(s) failed`)
    process.exit(1)
  }
  console.log('[SUCCESS]: storage-tab-lock-test passed')
}

void main()
