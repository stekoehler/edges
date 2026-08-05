/**
 * Multi-tab guard — one active editor per origin via BroadcastChannel.
 */

import { randomId } from '../../crypto/randomId'

const CHANNEL = 'edges-studio-tab'

export interface TabLockHandle {
  readonly tabId: string
  close(): void
}

export function initTabLock(onConflict: (blocked: boolean) => void): TabLockHandle | null {
  if (typeof BroadcastChannel === 'undefined') return null

  const tabId = randomId()
  const bc = new BroadcastChannel(CHANNEL)

  const onMessage = (event: MessageEvent<{ type: string; tabId: string }>) => {
    const data = event.data
    if (!data?.tabId || data.tabId === tabId) return
    if (data.type === 'hello') {
      if (data.tabId < tabId) {
        onConflict(true)
      } else {
        bc.postMessage({ type: 'block', tabId })
      }
    } else if (data.type === 'block') {
      onConflict(true)
    }
  }

  bc.addEventListener('message', onMessage)
  bc.postMessage({ type: 'hello', tabId })

  return {
    tabId,
    close() {
      bc.removeEventListener('message', onMessage)
      bc.close()
    },
  }
}
