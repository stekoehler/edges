/** Plain-language durability labels for the shell. */

import type { DurabilityState } from './durability'

export function durabilityHint(
  state: DurabilityState,
  savedAt: number | null,
  formatWhen: (ms: number) => string,
): string | null {
  switch (state) {
    case 'file_saving':
      return 'Saving to your file…'
    case 'file_saved':
      return savedAt ? `Saved to your file · ${formatWhen(savedAt)}` : 'Saved to your file'
    case 'file_unsaved':
      return 'Not saved to your file yet'
    case 'file_permission_needed':
      return 'Allow saving to your file'
    case 'file_missing':
      return 'File not found — choose again'
    case 'file_error':
      return 'Could not save to your file'
    case 'cache_saving':
      return 'Saving recovery copy…'
    case 'cache_saved':
      return 'Recovery copy in browser only'
    case 'cache_error':
      return 'Recovery save failed'
    default:
      return null
  }
}
