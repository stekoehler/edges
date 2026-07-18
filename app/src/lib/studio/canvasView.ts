/** Canvas zoom — intrinsic SVG scale (crisp vectors) instead of CSS bitmap upscale. */

import { derived, writable } from 'svelte/store'

export const RINK_PX_PER_M = 14
export const ZOOM_MIN = 0.35
export const ZOOM_MAX = 8

export const canvasZoom = writable(1)
export const canvasRinkScale = derived(canvasZoom, (z) => RINK_PX_PER_M * z)

export function clampZoom(z: number): number {
  return Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, z))
}
