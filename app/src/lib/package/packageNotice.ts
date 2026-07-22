/** Non-fatal package load notices (e.g. newer formatVersion than app). */

import { writable } from 'svelte/store'

import { registerPackageLoadEffect } from '../document/core'

export const packageNotice = writable<string | null>(null)

registerPackageLoadEffect((pkg) => {
  const warnings = pkg.warnings?.filter(Boolean) ?? []
  packageNotice.set(warnings.length ? warnings.join(' ') : null)
})
