/** Screen-reader status text — mirrors StudioTopBar context hint priority (A11Y-005). */

import type { DurabilityState } from '../document/storage/durability'
import type { PlacementPhysicsHint } from './placementPhysics'

export interface StatusAnnouncementInput {
  placing: boolean
  placeLabel: string
  physicsHint: PlacementPhysicsHint | null
  pathDrawing: boolean
  pathDrawEditing: boolean
  pathDrawLabel: string
  placementMsg: string | null
  timelineMsg: string | null
  shareMessage: string | null
  shareError: string | null
  chapterView: { label: string; startSec: number; endSec: number } | null
  doc: unknown | null
  libraryActive: boolean
  tabBlocked: boolean
  tabFreed?: boolean
  fileConsentAuthorizing: boolean
  durabilityState: DurabilityState
  durabilityAtMs: number | null
  durabilityHintText: string | null
  saveStatus: 'idle' | 'saving' | 'saved' | 'error'
  saveAt: number | null
  saveAtLabel: string | null
  packageWarn: string | null
  showFsaaNudge: boolean
  fsaaNudgeCopy: string
  musicWarn: string | null
}

function saveHints(input: StatusAnnouncementInput): string | null {
  const parts: string[] = []
  if (input.tabFreed) {
    parts.push('The other EDGES tab is closed. Reload to edit here')
  } else if (input.tabBlocked) {
    parts.push('Another EDGES tab is open — editing is disabled here')
  } else if (input.fileConsentAuthorizing) {
    parts.push('Authorizing file access…')
  } else if (input.durabilityHintText) {
    parts.push(input.durabilityHintText)
  } else if (input.saveStatus === 'saving') {
    parts.push('Saving…')
  } else if (input.saveStatus === 'saved' && input.saveAtLabel) {
    parts.push(`Saved ${input.saveAtLabel}`)
  } else if (input.saveStatus === 'error') {
    parts.push('Save failed')
  }
  if (input.packageWarn) parts.push(input.packageWarn)
  if (input.showFsaaNudge) parts.push(input.fsaaNudgeCopy)
  if (input.musicWarn) parts.push(input.musicWarn)
  return parts.length ? parts.join(' · ') : null
}

/** Single polite announcement string; empty when nothing to announce. */
export function studioStatusAnnouncement(input: StatusAnnouncementInput): string {
  if (input.placing) {
    let msg = `Drag ${input.placeLabel} on rink to position. Press Escape to cancel.`
    if (input.physicsHint) msg += ` ${input.physicsHint.message}`
    return msg
  }
  if (input.pathDrawing) {
    const mode = input.pathDrawEditing ? 'Editing' : 'Drawing'
    return `${mode} path for ${input.pathDrawLabel}. Press Escape to cancel.`
  }
  if (input.placementMsg) return input.placementMsg
  if (input.timelineMsg) return input.timelineMsg
  if (input.shareMessage) return input.shareMessage
  if (input.shareError) return input.shareError
  if (input.chapterView) {
    const { label, startSec, endSec } = input.chapterView
    return `Chapter ${label}, ${Math.round(startSec)} to ${Math.round(endSec)} seconds`
  }
  if (input.doc) {
    const save = saveHints(input)
    if (save) return save
  }
  if (!input.libraryActive && !input.doc) return 'No program open'
  return ''
}
