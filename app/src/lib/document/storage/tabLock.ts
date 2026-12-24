/**
 * One editing tab at a time. The tab that was there first keeps editing; the others wait in line.
 *
 * Uses the browser's own lock (Web Locks), which it releases when a tab closes or crashes. Where
 * that is missing (an insecure origin such as the dev server over LAN) there is no guard.
 */

const LOCK_NAME = 'edges-studio-editor'

export interface TabLockHandle {
  close(): void
}

/** `onChange(true)`: another tab is editing. `onChange(false)`: that tab closed, this one is next. */
export function initTabLock(onChange: (blocked: boolean) => void): TabLockHandle | null {
  const locks = globalThis.navigator?.locks
  if (!locks) return null

  const waiting = new AbortController()
  let closed = false
  let release = () => {}
  const holdUntilClosed = () =>
    new Promise<void>((resolve) => {
      if (closed) resolve()
      release = resolve
    })

  void locks.request(LOCK_NAME, { ifAvailable: true }, (lock) => {
    if (lock || closed) return holdUntilClosed()
    onChange(true)
    locks
      .request(LOCK_NAME, { signal: waiting.signal }, () => {
        if (!closed) onChange(false)
        return holdUntilClosed()
      })
      .catch((err: unknown) => {
        // Closing a waiting tab aborts its place in the line; anything else is a real fault.
        if (!closed) console.error('[ERROR]: tab guard failed', err)
      })
  })

  return {
    close() {
      closed = true
      waiting.abort()
      release()
    },
  }
}
