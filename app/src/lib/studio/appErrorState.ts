/** Global fatal error surface — async failures + boundary coordination. */

import { writable } from 'svelte/store'

export const appFatalError = writable<string | null>(null)

/** Browser noise — not actionable app failures (theme/layout ResizeObserver churn). */
export function isBenignGlobalError(message: string): boolean {
  const normalized = message.trim()
  return (
    normalized.includes('ResizeObserver loop completed with undelivered notifications') ||
    normalized.includes('ResizeObserver loop limit exceeded')
  )
}

export function reportAppFatalError(message: string): void {
  if (isBenignGlobalError(message)) return
  appFatalError.set(message)
}

export function clearAppFatalError(): void {
  appFatalError.set(null)
}

export function installGlobalErrorHandlers(): void {
  if (typeof window === 'undefined') return

  window.addEventListener('error', (event) => {
    const message = event.message || 'An unexpected error occurred'
    if (isBenignGlobalError(message)) {
      event.preventDefault()
      return
    }
    reportAppFatalError(message)
  })

  window.addEventListener('unhandledrejection', (event) => {
    const reason = event.reason
    const message =
      reason instanceof Error ? reason.message : typeof reason === 'string' ? reason : 'An unexpected error occurred'
    if (isBenignGlobalError(message)) {
      event.preventDefault()
      return
    }
    reportAppFatalError(message)
  })
}

export function reloadApp(): void {
  if (typeof window !== 'undefined') window.location.reload()
}

export function returnToLibraryHard(): void {
  if (typeof window === 'undefined') return
  clearAppFatalError()
  // Studio lives at /studio — `/` is the landing page, which would strand a crashed session.
  window.location.href = '/studio/'
}
