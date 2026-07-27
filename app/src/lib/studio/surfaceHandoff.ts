/** Library ↔ Studio surface handoff — transitions + timing. */

import { tick } from 'svelte'
import { cubicIn, cubicOut } from 'svelte/easing'
import type { TransitionConfig } from 'svelte/transition'

export type SurfaceHandoffDirection = 'to-studio' | 'to-library'

export interface SurfaceHandoffState {
  label: string
  direction: SurfaceHandoffDirection
}

const STUDIO_IN_MS = 540
const STUDIO_OUT_MS = 400
const LIBRARY_IN_MS = 500
const LIBRARY_OUT_MS = 360
const HANDOFF_MIN_MS = 440
const HANDOFF_HOLD_MS = 160

export { HANDOFF_MIN_MS }

export function prefersReducedSurfaceMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

function instant(): TransitionConfig {
  return { duration: 0 }
}

export function studioSurfaceIn(_node: Element, opts?: { duration?: number }): TransitionConfig {
  if (prefersReducedSurfaceMotion()) return instant()
  const duration = opts?.duration ?? STUDIO_IN_MS
  return {
    duration,
    easing: cubicOut,
    css: (t) => {
      const scale = 0.982 + t * 0.018
      const blur = (1 - t) * 12
      const y = (1 - t) * 14
      return `opacity:${t};transform:translate3d(0,${y}px,0) scale(${scale});filter:blur(${blur}px);`
    },
  }
}

export function studioSurfaceOut(_node: Element, opts?: { duration?: number }): TransitionConfig {
  if (prefersReducedSurfaceMotion()) return instant()
  const duration = opts?.duration ?? STUDIO_OUT_MS
  return {
    duration,
    easing: cubicIn,
    css: (t) => {
      const u = 1 - t
      const scale = 0.99 + u * 0.01
      const blur = u * 10
      const y = u * 10
      return `opacity:${u};transform:translate3d(0,${y}px,0) scale(${scale});filter:blur(${blur}px);`
    },
  }
}

export function librarySurfaceIn(_node: Element, opts?: { duration?: number }): TransitionConfig {
  if (prefersReducedSurfaceMotion()) return instant()
  const duration = opts?.duration ?? LIBRARY_IN_MS
  return {
    duration,
    easing: cubicOut,
    css: (t) => {
      const scale = 0.988 + t * 0.012
      const blur = (1 - t) * 10
      return `opacity:${t};transform:scale(${scale});filter:blur(${blur}px);`
    },
  }
}

export function librarySurfaceOut(_node: Element, opts?: { duration?: number }): TransitionConfig {
  if (prefersReducedSurfaceMotion()) return instant()
  const duration = opts?.duration ?? LIBRARY_OUT_MS
  return {
    duration,
    easing: cubicIn,
    css: (t) => {
      const u = 1 - t
      const scale = 1 + t * 0.012
      const blur = t * 14
      return `opacity:${u};transform:scale(${scale});filter:blur(${blur}px);`
    },
  }
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

/** Brief blade-trace veil while the surface cross-fades underneath. */
export async function runSurfaceHandoff(
  label: string,
  direction: SurfaceHandoffDirection,
  action: () => Promise<void>,
  setHandoff: (state: SurfaceHandoffState | null) => void,
): Promise<void> {
  if (prefersReducedSurfaceMotion()) {
    await action()
    setHandoff(null)
    return
  }

  setHandoff({ label, direction })
  try {
    const started = performance.now()
    await action()
    const remaining = Math.max(0, HANDOFF_MIN_MS - (performance.now() - started))
    if (remaining) await sleep(remaining)
    await tick()
    await sleep(HANDOFF_HOLD_MS)
  } finally {
    setHandoff(null)
  }
}
