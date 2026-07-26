/** Embed policy for write-through packs — copied from opened file binding. */

export interface PackPolicy {
  embedAudio: boolean
  embedAthlete: boolean
}

export const DEFAULT_PACK_POLICY: PackPolicy = {
  embedAudio: false,
  embedAthlete: false,
}

export function packPolicyFromLoadedPackage(options: {
  hasBundledAudio: boolean
  hasBundledAthlete: boolean
}): PackPolicy {
  return {
    embedAudio: options.hasBundledAudio,
    embedAthlete: options.hasBundledAthlete,
  }
}
