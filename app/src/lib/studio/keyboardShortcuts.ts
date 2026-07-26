/** Studio keyboard shortcuts — hold modifiers and chord catalog for settings UI. */

import { get, writable } from 'svelte/store'
import { setPaneLayoutMode, studioConfig, type PaneLayoutMode, type StudioConfig } from './studioConfig'

export interface StudioShortcuts {
  /** KeyboardEvent.code for hold-to-ripple (default R). */
  rippleHoldCode: string
}

export const DEFAULT_STUDIO_SHORTCUTS: StudioShortcuts = {
  rippleHoldCode: 'KeyR',
}

/** Ephemeral — true while the ripple-hold key is pressed. */
export const rippleTimelineHeld = writable(false)

/** True while Settings is capturing a shortcut rebind. */
export const shortcutCaptureActive = writable(false)

/** Set when Space+drag pan starts — suppresses play/pause on Space keyup. */
export const spacePanEngaged = writable(false)

export function isTypingTarget(target: EventTarget | null): boolean {
  const el = target as HTMLElement | null
  if (!el) return false
  const tag = el.tagName
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true
  return el.isContentEditable
}

export function isRippleEditActive(cfg: StudioConfig, held = false): boolean {
  return cfg.rippleTimelineMoves || held
}

export function matchesRippleHoldKey(e: KeyboardEvent, code: string): boolean {
  if (e.metaKey || e.ctrlKey || e.altKey) return false
  if (e.repeat) return true
  return e.code === code
}

/** ⌘⇧F / Ctrl⇧F — toggle docked vs floating pane layout. */
export function matchesTogglePaneLayoutChord(e: KeyboardEvent): boolean {
  if (e.altKey) return false
  if (!(e.metaKey || e.ctrlKey) || !e.shiftKey) return false
  return e.key.toLowerCase() === 'f'
}

function isUnmodifiedLetterKey(e: KeyboardEvent): boolean {
  return !e.metaKey && !e.ctrlKey && !e.altKey && !e.shiftKey
}

/** Space — play/pause on keyup unless Space was used to pan the rink. */
export function matchesPlayPauseKey(e: KeyboardEvent): boolean {
  return e.code === 'Space' && !e.metaKey && !e.ctrlKey && !e.altKey
}

/** P — toggle path draw on the selected element. */
export function matchesPathDrawKey(e: KeyboardEvent): boolean {
  return e.code === 'KeyP' && isUnmodifiedLetterKey(e)
}

/** , — nudge playhead back one beat. */
export function matchesNudgePlayheadBackKey(e: KeyboardEvent): boolean {
  return e.code === 'Comma' && isUnmodifiedLetterKey(e)
}

/** . — nudge playhead forward one beat. */
export function matchesNudgePlayheadForwardKey(e: KeyboardEvent): boolean {
  return e.code === 'Period' && isUnmodifiedLetterKey(e)
}

export function nextPaneLayoutMode(mode: PaneLayoutMode): PaneLayoutMode {
  return mode === 'docked' ? 'floating' : 'docked'
}

export function togglePaneLayoutFromShortcut(): void {
  const cfg = get(studioConfig)
  setPaneLayoutMode(nextPaneLayoutMode(cfg.paneLayoutMode))
}

/** Human label for a binding code (KeyR → R, Digit1 → 1). */
export function formatKeyCode(code: string): string {
  if (code.startsWith('Key') && code.length === 4) return code.slice(3)
  if (code.startsWith('Digit') && code.length === 6) return code.slice(5)
  if (code === 'Space') return 'Space'
  if (code.startsWith('Arrow')) return code.slice(5)
  return code
}

export interface ShortcutCatalogEntry {
  id: string
  label: string
  keys: string
  editable?: boolean
}

export const FIXED_SHORTCUT_CATALOG: readonly ShortcutCatalogEntry[] = [
  { id: 'settings', label: 'Open Settings', keys: '⌘,' },
  { id: 'newProgram', label: 'New program', keys: '⌘N' },
  { id: 'togglePaneLayout', label: 'Toggle Fixed / Floating panes', keys: '⌘⇧F' },
  { id: 'playPause', label: 'Play / pause music', keys: 'Space' },
  { id: 'nudgePlayhead', label: 'Nudge playhead ±1 beat', keys: ', / .' },
  { id: 'pathDraw', label: 'Draw / cancel path on selection', keys: 'P' },
  { id: 'undo', label: 'Undo', keys: '⌘Z' },
  { id: 'redo', label: 'Redo', keys: '⌘⇧Z / ⌘Y' },
  { id: 'copy', label: 'Copy element', keys: '⌘C' },
  { id: 'paste', label: 'Paste element', keys: '⌘V' },
  { id: 'duplicate', label: 'Duplicate element', keys: '⌘D' },
  { id: 'delete', label: 'Delete element', keys: 'Delete' },
] as const

export function rippleHoldCatalogEntry(code: string): ShortcutCatalogEntry {
  return {
    id: 'rippleHold',
    label: 'Ripple edit (hold while dragging)',
    keys: formatKeyCode(code),
    editable: true,
  }
}

/** Window listeners for hold-to-ripple. Returns teardown. */
export function installRippleHoldListeners(getCode: () => string): () => void {
  const clear = () => rippleTimelineHeld.set(false)

  const onKeyDown = (e: KeyboardEvent) => {
    if (get(shortcutCaptureActive)) return
    if (isTypingTarget(e.target)) return
    if (matchesRippleHoldKey(e, getCode())) {
      rippleTimelineHeld.set(true)
    }
  }

  const onKeyUp = (e: KeyboardEvent) => {
    if (e.code === getCode()) clear()
  }

  window.addEventListener('keydown', onKeyDown)
  window.addEventListener('keyup', onKeyUp)
  window.addEventListener('blur', clear)

  return () => {
    window.removeEventListener('keydown', onKeyDown)
    window.removeEventListener('keyup', onKeyUp)
    window.removeEventListener('blur', clear)
    clear()
  }
}

/** Accept a key for shortcut rebinding — letters, digits, arrows; no modifiers. */
export function captureShortcutCode(e: KeyboardEvent): string | null {
  if (e.metaKey || e.ctrlKey || e.altKey) return null
  if (e.key === 'Escape') return null
  if (e.key === 'Tab') return null
  if (e.code.startsWith('Key') || e.code.startsWith('Digit') || e.code.startsWith('Arrow')) {
    return e.code
  }
  if (e.code === 'Space') return e.code
  return null
}
