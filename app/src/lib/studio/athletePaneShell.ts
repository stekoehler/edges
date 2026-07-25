/** Cross-pane navigation into Athlete pane tabs (Protocol → Program settings). */

import { writable } from 'svelte/store'

export type AthletePaneTab = 'athlete' | 'program'

export const athletePaneTab = writable<AthletePaneTab>('athlete')

export function openAthleteProgramTab(): void {
  athletePaneTab.set('program')
}
