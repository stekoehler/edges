/** Tells a program's real music apart from the placeholder silence that stands in for it. */

import type { LoadedPackage } from '../types'
import { isPlaceholderAudio } from './silentWav'

/**
 * The program's real music, or null when there is none to save.
 *
 * `pkg.audioBlob` alone is not safe to persist: when music is missing it holds silence so the
 * timeline can still play. Anything that saves, caches or shares audio must go through here.
 */
export function programAudioBlob(pkg: LoadedPackage | null | undefined): Blob | null {
  const blob = pkg?.audioBlob
  if (!blob?.size || pkg?.musicMissing || isPlaceholderAudio(blob)) return null
  return blob
}
