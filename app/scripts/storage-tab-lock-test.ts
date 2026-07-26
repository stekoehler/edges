/**
 * Tab lock handshake (Stage 5).
 * Run: npx vite-node scripts/storage-tab-lock-test.ts
 */

import { initTabLock } from '../src/lib/document/storage/tabLock'

let failed = 0

function check(label: string, cond: boolean) {
  if (!cond) {
    console.error(`[FAIL]: ${label}`)
    failed++
  }
}

class MockBroadcastChannel {
  static channels = new Map<string, Set<MockBroadcastChannel>>()
  private listeners = new Set<(event: MessageEvent) => void>()

  constructor(public name: string) {
    if (!MockBroadcastChannel.channels.has(name)) {
      MockBroadcastChannel.channels.set(name, new Set())
    }
    MockBroadcastChannel.channels.get(name)!.add(this)
  }

  postMessage(data: unknown) {
    const peers = MockBroadcastChannel.channels.get(this.name)
    if (!peers) return
    for (const peer of peers) {
      if (peer === this) continue
      for (const listener of peer.listeners) {
        listener({ data } as MessageEvent)
      }
    }
  }

  addEventListener(_type: string, listener: (event: MessageEvent) => void) {
    this.listeners.add(listener)
  }

  removeEventListener(_type: string, listener: (event: MessageEvent) => void) {
    this.listeners.delete(listener)
  }

  close() {
    MockBroadcastChannel.channels.get(this.name)?.delete(this)
    this.listeners.clear()
  }
}

function main() {
  const ids = ['00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000002']
  let i = 0
  const originalUuid = crypto.randomUUID.bind(crypto)
  crypto.randomUUID = () => ids[i++] ?? originalUuid()
  ;(globalThis as { BroadcastChannel?: typeof MockBroadcastChannel }).BroadcastChannel =
    MockBroadcastChannel

  let firstBlocked = false
  const first = initTabLock((v) => {
    firstBlocked = v
  })
  check('first tab not blocked initially', !firstBlocked)

  let secondBlocked = false
  const second = initTabLock((v) => {
    secondBlocked = v
  })
  check('second tab blocked when first active', secondBlocked)
  check('first tab stays editable', !firstBlocked)

  first?.close()
  second?.close()
  crypto.randomUUID = originalUuid
  MockBroadcastChannel.channels.clear()

  if (failed) {
    console.error(`[ERROR]: ${failed} assertion(s) failed`)
    process.exit(1)
  }
  console.log('[SUCCESS]: storage-tab-lock-test passed')
}

main()
