/** Timeline / rink / annotation selection state. */

import { writable } from 'svelte/store'

import { registerUiReset } from '../resetRegistry'

export const selectedId = writable<string | null>(null)

/** Shift-selected movement-lane clips for step-sequence compile. */
export const selectedMovementIds = writable<string[]>([])

export const selectedAnnotationId = writable<string | null>(null)

registerUiReset(() => {
  selectedId.set(null)
  selectedMovementIds.set([])
  selectedAnnotationId.set(null)
})
