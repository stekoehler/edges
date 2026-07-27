/** @commercial Rinkside surface — see app/rinkside/README.md */

export interface PaneSlotLayout {
  slotIndex: number
  slotCount: number
  canRemove: boolean
  onMoveUp: () => void
  onMoveDown: () => void
  onRemove: () => void
}
