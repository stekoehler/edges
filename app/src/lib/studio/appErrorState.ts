/** Global fatal error surface — async failures + boundary coordination. */

import { writable } from 'svelte/store'

export const appFatalError = writable<string | null>(null)

export function reportAppFatalError(message: string): void {
  appFatalError.set(message)
}

export function clearAppFatalError(): void {
  appFatalError.set(null)
}

export function installGlobalErrorHandlers(): void {
  if (typeof window === 'undefined') return

  window.addEventListener('error', (event) => {
    reportAppFatalError(event.message || 'An unexpected error occurred')
  })

  window.addEventListener('unhandledrejection', (event) => {
    const reason = event.reason
    const message =
      reason instanceof Error ? reason.message : typeof reason === 'string' ? reason : 'An unexpected error occurred'
    reportAppFatalError(message)
  })
}

export function reloadApp(): void {
  if (typeof window !== 'undefined') window.location.reload()
}

export function returnToLibraryHard(): void {
  if (typeof window === 'undefined') return
  clearAppFatalError()
  window.location.href = '/'
}
