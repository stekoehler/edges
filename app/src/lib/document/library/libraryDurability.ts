/** Per-row durability labels for the library (read-only). */

import { fsaaAvailable } from '../storage/nativeFile'
import { loadFileBinding } from '../storage/fileBindings'
import type { PackageManifest } from '../../types'
import type { LibraryProgramRef } from './types'

export type LibraryDurabilityKind =
  | 'file_saved'
  | 'file_unsaved'
  | 'file_permission_needed'
  | 'file_missing'
  | 'recovery_only'
  | 'unknown'

export interface LibraryDurabilityView {
  kind: LibraryDurabilityKind
  label: string
}

export async function libraryDurabilityForRow(
  row: LibraryProgramRef,
  recoveryDocumentIds: Set<string>,
): Promise<LibraryDurabilityView> {
  if (row.stale) {
    return { kind: 'file_missing', label: 'File not found' }
  }

  const binding = await loadFileBinding(row.documentId)
  if (!binding) {
    if (recoveryDocumentIds.has(row.documentId)) {
      return { kind: 'recovery_only', label: 'Recovery only' }
    }
    return { kind: 'file_unsaved', label: 'Not saved to file' }
  }

  if (!fsaaAvailable()) {
    return { kind: 'file_unsaved', label: 'Not saved to file' }
  }

  if (binding.lastFileSaveAt) {
    return { kind: 'file_saved', label: 'Saved to file' }
  }

  return { kind: 'file_unsaved', label: 'Not saved to file' }
}

export function complianceBadgeLabel(
  status: PackageManifest['library'] extends { complianceStatus: infer S } ? S : string | undefined,
): string {
  switch (status) {
    case 'pass':
      return 'Pass'
    case 'warn':
      return 'Review'
    case 'fail':
      return 'Issues'
    case 'deferred':
      return 'Incomplete'
    default:
      return '—'
  }
}

export function rulesetChipLabel(row: LibraryProgramRef): string {
  const lib = row.library
  if (lib?.overlayLabel) return lib.overlayLabel
  if (lib?.rulesetLabel) return lib.rulesetLabel
  if (lib?.rulesetId) return lib.rulesetId
  return 'Ruleset unset'
}
