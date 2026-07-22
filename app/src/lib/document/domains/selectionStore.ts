/** Timeline / rink / annotation selection state. */

import { writable } from 'svelte/store'

import { registerUiReset } from '../resetRegistry'
import { clearMovementSelection } from './movementSelection.svelte'

export const selectedId = writable<string | null>(null)

export const selectedAnnotationId = writable<string | null>(null)

export {
  clearMovementSelection,
  movementSelect,
  removeMovementSelection,
  shiftExtendMovementSelection,
  toggleMovementSelection,
} from './movementSelection.svelte'

registerUiReset(() => {
  selectedId.set(null)
  clearMovementSelection()
  selectedAnnotationId.set(null)
})
