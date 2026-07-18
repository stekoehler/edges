import { writable } from 'svelte/store'

export type RosterSuccessCategory = 'jumps' | 'spins' | 'steps'

export interface RosterSuccessMenuState {
  clientX: number
  clientY: number
  category: RosterSuccessCategory
  code: string
  currentRate: number
}

export const rosterSuccessMenu = writable<RosterSuccessMenuState | null>(null)

export function openRosterSuccessMenu(state: RosterSuccessMenuState) {
  rosterSuccessMenu.set(state)
}

export function closeRosterSuccessMenu() {
  rosterSuccessMenu.set(null)
}
