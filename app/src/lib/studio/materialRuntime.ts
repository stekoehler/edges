/** Pointer + ambient material runtime — hue-shift, sweep-angle, ambient phase. */

import type { Material } from '../theme/material'

const POINTER_THROTTLE_MS = 33
const AMBIENT_INTERVAL_MS = 1000

let pointerRaf: number | undefined
let ambientTimer: ReturnType<typeof setInterval> | undefined
let studioEl: HTMLElement | null = null
let activeMaterial: Material | null = null

function setPointerVars(x: number, y: number) {
  const root = document.documentElement
  const material = activeMaterial
  const inf = material?.pointer.influence ?? 0
  const axis = material?.pointer.axis

  root.style.setProperty('--material-pointer-x', String(Math.round(x * 1000) / 1000))
  root.style.setProperty('--material-pointer-y', String(Math.round(y * 1000) / 1000))

  if (inf > 0 && axis === 'angle') {
    const angle = Math.round(Math.atan2(y - 0.5, x - 0.5) * (180 / Math.PI) + 90)
    root.style.setProperty('--material-sweep-angle', `${angle}deg`)
  }

  if (inf > 0 && axis === 'hue') {
    const shift = (x - 0.5) * inf * 120
    root.style.setProperty('--material-hue-shift', `${shift.toFixed(1)}deg`)
  } else {
    root.style.removeProperty('--material-hue-shift')
  }
}

function onPointerMove(ev: PointerEvent) {
  if (!studioEl) return
  const rect = studioEl.getBoundingClientRect()
  if (rect.width <= 0 || rect.height <= 0) return
  const x = (ev.clientX - rect.left) / rect.width
  const y = (ev.clientY - rect.top) / rect.height
  if (pointerRaf) cancelAnimationFrame(pointerRaf)
  pointerRaf = requestAnimationFrame(() => setPointerVars(x, y))
}

let lastPointerMs = 0
function onPointerMoveThrottled(ev: PointerEvent) {
  const now = performance.now()
  if (now - lastPointerMs < POINTER_THROTTLE_MS) return
  lastPointerMs = now
  onPointerMove(ev)
}

function tickAmbient() {
  if (!activeMaterial || activeMaterial.ambient.speed <= 0) return
  const root = document.documentElement
  const t = performance.now() / 1000
  const phase = (t * activeMaterial.ambient.speed * 360) % 360
  root.style.setProperty('--material-ambient-phase', `${phase.toFixed(2)}deg`)
}

export function stopMaterialRuntime() {
  if (pointerRaf) cancelAnimationFrame(pointerRaf)
  pointerRaf = undefined
  if (ambientTimer) clearInterval(ambientTimer)
  ambientTimer = undefined
  studioEl?.removeEventListener('pointermove', onPointerMoveThrottled)
  studioEl = null
  activeMaterial = null
}

export function startMaterialRuntime(container: HTMLElement, material: Material) {
  stopMaterialRuntime()
  activeMaterial = material
  studioEl = container

  const needsStudioPointer =
    material.pointer.influence > 0 &&
    material.pointer.axis !== 'position'

  if (needsStudioPointer) {
    studioEl.addEventListener('pointermove', onPointerMoveThrottled, { passive: true })
  }

  if (material.ambient.speed > 0) {
    ambientTimer = setInterval(tickAmbient, AMBIENT_INTERVAL_MS)
  }
}

export function syncMaterialRuntime(container: HTMLElement | null, material: Material) {
  const needsPointer =
    material.pointer.influence > 0 && material.pointer.axis !== 'position'
  const needsAmbient = material.ambient.speed > 0
  if (!needsPointer && !needsAmbient) {
    stopMaterialRuntime()
    return
  }
  if (!container) {
    stopMaterialRuntime()
    return
  }
  startMaterialRuntime(container, material)
}

export function setMaterialPointerVarsForTest(x: number, y: number) {
  setPointerVars(x, y)
}
