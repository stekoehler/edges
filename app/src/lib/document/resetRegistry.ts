/**
 * UI reset registry — decouples document load/restore from Studio session state.
 *
 * Today `resetStudioUiState()` in store.ts clears stores inline. Commit 1 moves
 * those clears into domain modules that register here; `setPackage` / `restoreProgramVersion`
 * call `runUiResets()` instead.
 *
 * @see ARCHITECTURE.md § Reset registry
 */

export type UiResetFn = () => void

const resets: UiResetFn[] = []

/** Register a callback to run when the loaded document is replaced. Returns unsubscribe. */
export function registerUiReset(fn: UiResetFn): () => void {
  resets.push(fn)
  return () => {
    const i = resets.indexOf(fn)
    if (i >= 0) resets.splice(i, 1)
  }
}

/** Run all registered UI resets (order = registration order). */
export function runUiResets(): void {
  for (const fn of resets) {
    fn()
  }
}

/** Test helper — clear registry between tests. */
export function clearUiResetsForTests(): void {
  resets.length = 0
}
