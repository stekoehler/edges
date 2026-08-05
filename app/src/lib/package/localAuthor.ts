/**
 * Anonymous local author marker for manifest provenance (WP-02).
 * Future account system can replace `local:{id}` without a format change.
 */

import { randomId } from '../crypto/randomId'

const INSTALL_ID_KEY = 'edges.install.id'

let nodeInstallId: string | null = null

function newInstallId(): string {
  return randomId()
}

/** Stable per-browser install id (localStorage). Node/tests use in-process fallback. */
export function getInstallId(): string {
  if (typeof localStorage !== 'undefined') {
    try {
      const existing = localStorage.getItem(INSTALL_ID_KEY)
      if (existing?.trim()) return existing.trim()
      const id = newInstallId()
      localStorage.setItem(INSTALL_ID_KEY, id)
      return id
    } catch {
      /* ignore quota / privacy mode */
    }
  }
  nodeInstallId ??= newInstallId()
  return nodeInstallId
}

/** Manifest createdBy / lastModifiedBy value for this install. */
export function getLocalAuthorMarker(): string {
  return `local:${getInstallId()}`
}
