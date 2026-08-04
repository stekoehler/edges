/** Help overlay shell — open state + tab registry. Mirrors settingsShell.ts's pattern. */

import { get, writable } from 'svelte/store'

export type HelpTabId = 'what-is-edges' | 'send-a-program' | 'privacy-and-licensing'

export interface HelpTabDef {
  id: HelpTabId
  label: string
}

export const HELP_TABS: readonly HelpTabDef[] = [
  { id: 'what-is-edges', label: 'What is EDGES?' },
  { id: 'send-a-program', label: 'Send a program' },
  { id: 'privacy-and-licensing', label: 'Privacy & licensing' },
] as const

export const helpOpen = writable(false)
export const helpTab = writable<HelpTabId>('what-is-edges')

export function openHelp(tab?: HelpTabId): void {
  if (tab) helpTab.set(tab)
  helpOpen.set(true)
}

export function closeHelp(): void {
  helpOpen.set(false)
}

export function toggleHelp(tab?: HelpTabId): void {
  if (get(helpOpen)) {
    closeHelp()
    return
  }
  openHelp(tab)
}

export function setHelpTab(tab: HelpTabId): void {
  helpTab.set(tab)
}

export function helpTabDef(id: HelpTabId): HelpTabDef {
  return HELP_TABS.find((t) => t.id === id) ?? HELP_TABS[0]
}
