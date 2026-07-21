/** Palette-derived scrim for glass / input surfaces (replaces hardcoded white rgba). */

import type { ThemeMode } from './types'
import { mixOklch, tintWashOklch } from './oklch'

/** Calibrated so light-mode Ice scrim ≈ legacy white-alpha stacks. */
const LIGHT_SCRIM_WHITE_MIX = 0.9
const DARK_SCRIM_INK_MIX = 0.35
const LIGHT_VEIL_CHROMA_SCALE = 2.4
const DARK_VEIL_CHROMA_SCALE = 3.2

export function deriveScrimBase(
  surface: string,
  ink: string,
  mode: ThemeMode,
  veilStrength: number,
): string {
  const endpoint =
    mode === 'light'
      ? mixOklch(surface, '#ffffff', LIGHT_SCRIM_WHITE_MIX)
      : mixOklch(ink, surface, DARK_SCRIM_INK_MIX)
  const scale = mode === 'light' ? LIGHT_VEIL_CHROMA_SCALE : DARK_VEIL_CHROMA_SCALE
  return tintWashOklch(endpoint, surface, veilStrength * scale)
}

export function scrimRgbTriplet(hex: string): string {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim())
  if (!m) return '255, 255, 255'
  const n = parseInt(m[1], 16)
  return `${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}`
}

export function scrimRgba(scrimHex: string, alpha: number): string {
  const a = Math.round(alpha * 1000) / 1000
  return `rgba(${scrimRgbTriplet(scrimHex)}, ${a})`
}

/** Knob/halo stroke — lifted from scrim on dark, near-white on light. */
export function deriveKnobFill(scrimHex: string, mode: ThemeMode): string {
  return mode === 'light' ? mixOklch(scrimHex, '#ffffff', 0.55) : mixOklch(scrimHex, '#ffffff', 0.22)
}
