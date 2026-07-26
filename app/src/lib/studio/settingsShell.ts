/**
 * Settings overlay shell — open state, active tab, tab registry (WP-C).
 * Controls migrate here in later stages; C1 is chrome + placeholders only.
 */

import { get, writable } from 'svelte/store'

export type SettingsTabId =
  | 'personalization'
  | 'timeline'
  | 'studio'
  | 'layout'
  | 'appearance'
  | 'accessibility'
  | 'glyphs'
  | 'data'
  | 'compliance'

export type SettingsContentWidth = 'narrow' | 'medium' | 'wide'

export interface SettingsTabDef {
  id: SettingsTabId
  label: string
  /** Short copy for the detail pane header (C1 placeholders). */
  description: string
  /** Detail column width — appearance uses full pane width. */
  contentWidth: SettingsContentWidth
  /** When false, description is omitted (nav label is enough). */
  showDescription: boolean
}

/** Left-nav tab order — accrete new tabs by appending here. */
export const SETTINGS_TABS: readonly SettingsTabDef[] = [
  {
    id: 'personalization',
    label: 'Personalization',
    description: 'Rink display, heatmap overlay, and timeline glide blocking.',
    contentWidth: 'medium',
    showDescription: false,
  },
  {
    id: 'timeline',
    label: 'Timeline & Music',
    description: 'Duration defaults and snap-to-beat will live here. Beat grid stays on the timeline header.',
    contentWidth: 'narrow',
    showDescription: false,
  },
  {
    id: 'studio',
    label: 'Studio',
    description: 'Keyboard shortcuts and reset for studio prefs.',
    contentWidth: 'narrow',
    showDescription: false,
  },
  {
    id: 'layout',
    label: 'Layout',
    description: 'Pane mode, dock splits, and floating layout reset. Fixed/Floating: top bar or ⌘⇧F.',
    contentWidth: 'narrow',
    showDescription: true,
  },
  {
    id: 'appearance',
    label: 'Appearance',
    description: 'Themes, swatches, corners, and saved looks.',
    contentWidth: 'wide',
    showDescription: false,
  },
  {
    id: 'accessibility',
    label: 'Accessibility',
    description: 'Interface size and future motion/contrast preferences.',
    contentWidth: 'narrow',
    showDescription: true,
  },
  {
    id: 'glyphs',
    label: 'Glyphs',
    description: 'Rink marker shapes per element type (timeline keeps text labels in v1).',
    contentWidth: 'narrow',
    showDescription: true,
  },
  {
    id: 'data',
    label: 'Data',
    description: 'Athlete data source, profile import, and demo profile.',
    contentWidth: 'medium',
    showDescription: false,
  },
  {
    id: 'compliance',
    label: 'Compliance',
    description: 'ISU profile sign-off and custom profile library — see docs/COMPLIANCE_PLAN.md.',
    contentWidth: 'wide',
    showDescription: false,
  },
] as const

export const settingsOpen = writable(false)
export const settingsTab = writable<SettingsTabId>('appearance')

export function openSettings(tab?: SettingsTabId): void {
  if (tab) settingsTab.set(tab)
  settingsOpen.set(true)
}

export function closeSettings(): void {
  settingsOpen.set(false)
}

export function toggleSettings(tab?: SettingsTabId): void {
  if (get(settingsOpen)) {
    closeSettings()
    return
  }
  openSettings(tab)
}

export function setSettingsTab(tab: SettingsTabId): void {
  settingsTab.set(tab)
}

export function settingsTabDef(id: SettingsTabId): SettingsTabDef {
  return SETTINGS_TABS.find((t) => t.id === id) ?? SETTINGS_TABS[0]
}
