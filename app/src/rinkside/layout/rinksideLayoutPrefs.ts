/** @commercial Rinkside surface — see app/rinkside/README.md */

export type RinksidePaneId = 'sequence' | 'map' | 'notes'

const STORAGE_KEY = 'edges.rinkside.layout.v1'
const ALL_PANES: RinksidePaneId[] = ['sequence', 'map', 'notes']

export interface RinksideLayoutPrefs {
  slots: RinksidePaneId[]
  slotWeights: number[]
}

export const DEFAULT_RINKSIDE_LAYOUT: RinksideLayoutPrefs = {
  slots: ['sequence'],
  slotWeights: [1],
}

function defaultWeightForPane(id: RinksidePaneId): number {
  switch (id) {
    case 'sequence':
      return 1.65
    case 'map':
      return 1
    case 'notes':
      return 0.72
  }
}

export function defaultSlotWeights(slots: RinksidePaneId[]): number[] {
  if (slots.length === 1) return [1]
  if (slots.length === 2) return [1.65, 1]
  return [1.15, 0.72, 0.48]
}

function normalizeWeights(slots: RinksidePaneId[], weights: unknown): number[] {
  const defaults = defaultSlotWeights(slots)
  if (!Array.isArray(weights)) return defaults
  const next = slots.map((_, index) => {
    const raw = weights[index]
    const value = typeof raw === 'number' && Number.isFinite(raw) ? raw : defaults[index] ?? 1
    return Math.max(0.22, value)
  })
  return next.length === slots.length ? next : defaults
}

function normalizeSlots(slots: unknown): RinksidePaneId[] {
  if (!Array.isArray(slots)) return ['sequence']
  const seen = new Set<RinksidePaneId>()
  const out: RinksidePaneId[] = []
  for (const id of slots) {
    if (id !== 'sequence' && id !== 'map' && id !== 'notes') continue
    if (seen.has(id)) continue
    seen.add(id)
    out.push(id)
    if (out.length >= 3) break
  }
  return out.length ? out : ['sequence']
}

export function alignSlotWeights(
  slots: RinksidePaneId[],
  existing?: readonly number[],
): number[] {
  if (existing && existing.length === slots.length) {
    return normalizeWeights(slots, existing)
  }
  return slots.map((id, index) => {
    const fromExisting = existing?.[index]
    if (typeof fromExisting === 'number' && Number.isFinite(fromExisting)) {
      return Math.max(0.22, fromExisting)
    }
    return defaultWeightForPane(id)
  })
}

export function loadRinksideLayoutPrefs(): RinksideLayoutPrefs {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return structuredClone(DEFAULT_RINKSIDE_LAYOUT)
    const parsed = JSON.parse(raw) as Partial<RinksideLayoutPrefs>
    const slots = normalizeSlots(parsed.slots)
    return {
      slots,
      slotWeights: normalizeWeights(slots, parsed.slotWeights),
    }
  } catch {
    return structuredClone(DEFAULT_RINKSIDE_LAYOUT)
  }
}

export function saveRinksideLayoutPrefs(prefs: RinksideLayoutPrefs): void {
  const slots = normalizeSlots(prefs.slots)
  const next: RinksideLayoutPrefs = {
    slots,
    slotWeights: normalizeWeights(slots, prefs.slotWeights),
  }
  localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
}

export function availablePanesToAdd(current: RinksidePaneId[]): RinksidePaneId[] {
  const set = new Set(current)
  return ALL_PANES.filter((id) => !set.has(id))
}

export function paneLabel(id: RinksidePaneId): string {
  switch (id) {
    case 'sequence':
      return 'Sequence'
    case 'map':
      return 'Map'
    case 'notes':
      return 'Notes'
  }
}
