/** Embed policy for write-through packs — copied from opened file binding. */

import type { LoadedPackage } from '../../types'

export interface PackPolicy {
  embedAudio: boolean
  embedAthlete: boolean
}

export const DEFAULT_PACK_POLICY: PackPolicy = {
  embedAudio: false,
  embedAthlete: false,
}

/** A coach's own new program carries its song, so the file is complete on any computer. */
export const NEW_PROGRAM_PACK_POLICY: PackPolicy = {
  embedAudio: true,
  embedAthlete: false,
}

/**
 * Saving keeps what the opened file itself carried. A file that names a song but doesn't contain
 * it may have left it out deliberately, so a copy cached in this browser is not added. A file with
 * no song at all left nothing out: one attached later is saved, as for a new program.
 */
export function packPolicyFromFile(pkg: LoadedPackage): PackPolicy {
  return {
    embedAudio: Boolean(pkg.musicInFile) || !pkg.program.music?.audioRef,
    embedAthlete: Boolean(pkg.athleteProfile),
  }
}
