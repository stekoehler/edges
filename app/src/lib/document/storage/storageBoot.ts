/** Boot-time storage helpers — persist request + low-quota warning. */

import { packageNotice } from '../../package/packageNotice'
import { get } from 'svelte/store'

const LOW_STORAGE_BYTES = 50 * 1024 * 1024

export async function tryPersistStorage(nav: Navigator | undefined): Promise<boolean> {
  if (!nav?.storage?.persist) return false
  try {
    return await nav.storage.persist()
  } catch {
    return false
  }
}

export function lowStorageWarning(
  usage: number,
  quota: number,
  thresholdBytes = LOW_STORAGE_BYTES,
): string | null {
  const free = quota - usage
  if (quota > 0 && free < thresholdBytes) {
    return 'Browser storage is nearly full — recovery copies may fail.'
  }
  return null
}

export async function initStorageBoot(nav: Navigator | undefined = globalThis.navigator): Promise<void> {
  await tryPersistStorage(nav)

  if (!nav?.storage?.estimate) return

  try {
    const { usage = 0, quota = 0 } = await nav.storage.estimate()
    const msg = lowStorageWarning(usage, quota)
    if (msg) {
      const existing = get(packageNotice)
      packageNotice.set(existing ? `${existing} ${msg}` : msg)
    }
  } catch {
    /* estimate unavailable */
  }
}
