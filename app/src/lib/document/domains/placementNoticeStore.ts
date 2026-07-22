/** Placement feedback strip — full placement domain in Phase 2 step 7. */

import { writable } from 'svelte/store'

export const placementNotice = writable<string | null>(null)

let placementNoticeTimer: ReturnType<typeof setTimeout> | undefined

export function flashPlacementNotice(text: string, ms = 5000) {
  placementNotice.set(text)
  if (placementNoticeTimer) clearTimeout(placementNoticeTimer)
  placementNoticeTimer = setTimeout(() => {
    placementNotice.set(null)
    placementNoticeTimer = undefined
  }, ms)
}
