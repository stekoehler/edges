export interface CanvasNav {
  beginPan: (e: { clientX: number; clientY: number }) => void
  spacePan: () => boolean
}
