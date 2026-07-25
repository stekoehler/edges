import { defaultCatalogueElementCodeGroups } from '../data/registry'

/** Solo jump codes from default SOV catalogue for rule pickers. */
export function catalogueSoloJumpCodes(): string[] {
  const groups = defaultCatalogueElementCodeGroups()
  return groups.find((g) => g.id === 'jumps')?.codes ?? []
}
