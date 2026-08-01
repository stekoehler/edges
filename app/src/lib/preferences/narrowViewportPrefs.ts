/** Narrow-viewport notice dismissal — per session, not permanent (coach-local, not .edges). */

const DISMISSED_KEY = 'edges.studio.narrowViewportNotice.dismissed.v1'

export function wasNarrowViewportNoticeDismissed(): boolean {
  try {
    return sessionStorage.getItem(DISMISSED_KEY) === '1'
  } catch {
    return false
  }
}

export function dismissNarrowViewportNotice(): void {
  try {
    sessionStorage.setItem(DISMISSED_KEY, '1')
  } catch {
    /* best-effort */
  }
}
