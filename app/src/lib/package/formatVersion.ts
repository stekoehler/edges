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
