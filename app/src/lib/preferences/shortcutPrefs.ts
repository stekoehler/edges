/** Coach-local keyboard shortcut bindings — persisted in coachPrefs.v1. */

import { writable } from 'svelte/store'

import {
  DEFAULT_STUDIO_SHORTCUTS,
  type StudioShortcuts,
} from '../studio/keyboardShortcuts'
import { DEFAULT_STUDIO_CONFIG } from '../studio/studioConfig'
import { loadCoachPrefsDocument, saveCoachPrefsDocument } from './coachPrefs'

export const studioShortcuts = writable<StudioShortcuts>({ ...DEFAULT_STUDIO_SHORTCUTS })

function loadShortcutsFromPrefs(): StudioShortcuts {
  const doc = loadCoachPrefsDocument(DEFAULT_STUDIO_CONFIG)
  return { ...DEFAULT_STUDIO_SHORTCUTS, ...doc.shortcuts }
}

studioShortcuts.set(loadShortcutsFromPrefs())

export function setStudioShortcuts(patch: Partial<StudioShortcuts>): void {
  studioShortcuts.update((current) => {
    const next = { ...current, ...patch }
    const doc = loadCoachPrefsDocument(DEFAULT_STUDIO_CONFIG)
    saveCoachPrefsDocument({ ...doc, shortcuts: next })
    return next
  })
}

export function shortcutsAtDefaults(current: StudioShortcuts = loadShortcutsFromPrefs()): boolean {
  return current.rippleHoldCode === DEFAULT_STUDIO_SHORTCUTS.rippleHoldCode
}

export function resetStudioShortcuts(): void {
  const doc = loadCoachPrefsDocument(DEFAULT_STUDIO_CONFIG)
  const next = { ...DEFAULT_STUDIO_SHORTCUTS }
  saveCoachPrefsDocument({ ...doc, shortcuts: next })
  studioShortcuts.set(next)
}
