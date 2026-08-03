/**
 * Single source of truth for package / program format versions (WP-02).
 * Canonical values live in data/format/version.json — do not duplicate literals.
 */

import versionData from '@data/format/version.json'

export const PACKAGE_VERSION = versionData.packageVersion
export const CURRENT_PROGRAM_FORMAT_VERSION = versionData.programFormatVersion
export const APP_VERSION = versionData.appVersion

/** Tool string stamped on manifest.exportedBy from the app. */
export const EXPORTED_BY_APP = `edges-app/${APP_VERSION}`

/** Tool string stamped on manifest.exportedBy from Python CLI pack. */
export const EXPORTED_BY_PACK = `edges-pack/${APP_VERSION}`

/** Program format versions this app can read (migration may upgrade older). */
export const SUPPORTED_PROGRAM_FORMAT_VERSIONS = ['0.2', '0.3', '0.4'] as const

/** Highest program formatVersion this app fully understands. */
export const MAX_READ_PROGRAM_FORMAT_VERSION = CURRENT_PROGRAM_FORMAT_VERSION

/** Dotted-integer version compare ("0.2" vs "0.10", "1.0" vs "1.2") — shared by program and
 * package version gates so both degrade the same way (older readable, newer warns, never
 * refuses — E6). */
export function compareFormatVersions(a: string, b: string): number {
  const parse = (v: string) => v.split('.').map((part) => Number.parseInt(part, 10) || 0)
  const av = parse(a)
  const bv = parse(b)
  const len = Math.max(av.length, bv.length)
  for (let i = 0; i < len; i++) {
    const diff = (av[i] ?? 0) - (bv[i] ?? 0)
    if (diff !== 0) return diff
  }
  return 0
}
