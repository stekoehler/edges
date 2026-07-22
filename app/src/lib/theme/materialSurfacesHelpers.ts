/** Helpers kept separate to avoid circular imports with material.ts */

import type { Material, MaterialClass } from './material'

export function dataSurfacesForMaterial(material: Material): MaterialClass[] {
  return [...material.enabledOn]
}

export function isMaterialEnabledOn(material: Material, surface: MaterialClass): boolean {
  return material.enabledOn.includes(surface)
}
