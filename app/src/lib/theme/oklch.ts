/** OKLCH color math for theme derivation (Phase 3). L/C in 0–1 scale; h in degrees. */

export interface Oklch {
  L: number
  C: number
  h: number
}

export interface Rgb {
  r: number
  g: number
  b: number
}

export function hexToRgb(hex: string): Rgb | null {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim())
  if (!m) return null
  const n = parseInt(m[1], 16)
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 }
}

export function rgbToHex({ r, g, b }: Rgb): string {
  const clamp = (v: number) => Math.round(Math.min(255, Math.max(0, v)))
  return `#${[clamp(r), clamp(g), clamp(b)].map((v) => v.toString(16).padStart(2, '0')).join('')}`
}

function linSRGB(c: number): number {
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
}

function delinSRGB(c: number): number {
  return c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055
}

function rgbToOklab(r: number, g: number, b: number): { L: number; a: number; b: number } {
  const lr = linSRGB(r)
  const lg = linSRGB(g)
  const lb = linSRGB(b)
  const l = 0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb
  const m = 0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb
  const s = 0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb
  const l_ = Math.cbrt(l)
  const m_ = Math.cbrt(m)
  const s_ = Math.cbrt(s)
  return {
    L: 0.2104542553 * l_ + 0.793617785 * m_ - 0.0040720468 * s_,
    a: 1.9779984951 * l_ - 2.428592205 * m_ + 0.4505937099 * s_,
    b: 0.0259040371 * l_ + 0.7827717662 * m_ - 0.808675766 * s_,
  }
}

function oklabToRgb(L: number, a: number, b: number): Rgb {
  const l_ = L + 0.3963377774 * a + 0.2158037573 * b
  const m_ = L - 0.1055613458 * a - 0.0638541728 * b
  const s_ = L - 0.0894841775 * a - 1.291485548 * b
  const l = l_ ** 3
  const m = m_ ** 3
  const s = s_ ** 3
  return {
    r: delinSRGB(+4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s) * 255,
    g: delinSRGB(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s) * 255,
    b: delinSRGB(-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s) * 255,
  }
}

export function oklabToOklch(L: number, a: number, b: number): Oklch {
  const C = Math.sqrt(a * a + b * b)
  let h = (Math.atan2(b, a) * 180) / Math.PI
  if (h < 0) h += 360
  return { L, C, h }
}

export function oklchToOklab({ L, C, h }: Oklch): { L: number; a: number; b: number } {
  const hr = (h * Math.PI) / 180
  return { L, a: C * Math.cos(hr), b: C * Math.sin(hr) }
}

export function hexToOklch(hex: string): Oklch | null {
  const rgb = hexToRgb(hex)
  if (!rgb) return null
  const lab = rgbToOklab(rgb.r / 255, rgb.g / 255, rgb.b / 255)
  return oklabToOklch(lab.L, lab.a, lab.b)
}

export function oklchToHex(oklch: Oklch): string {
  const lab = oklchToOklab(oklch)
  return rgbToHex(oklabToRgb(lab.L, lab.a, lab.b))
}

function clamp01(x: number): number {
  return Math.min(1, Math.max(0, x))
}

/** Interpolate in OKLCH along the shorter hue arc. */
export function mixOklch(hexA: string, hexB: string, t: number): string {
  const a = hexToOklch(hexA)
  const b = hexToOklch(hexB)
  if (!a || !b) return hexB
  let dh = b.h - a.h
  if (dh > 180) dh -= 360
  if (dh < -180) dh += 360
  return oklchToHex({
    L: a.L + (b.L - a.L) * t,
    C: a.C + (b.C - a.C) * t,
    h: (a.h + dh * t + 360) % 360,
  })
}

export function adjustOklch(
  hex: string,
  delta: { l?: number; c?: number; h?: number },
): string {
  const o = hexToOklch(hex)
  if (!o) return hex
  return oklchToHex({
    L: clamp01(o.L + (delta.l ?? 0)),
    C: Math.max(0, o.C + (delta.c ?? 0)),
    h: (o.h + (delta.h ?? 0) + 360) % 360,
  })
}

/** Same-hue gradation only — family derivations must not rotate hue. */
export function gradateOklch(hex: string, delta: { l?: number; c?: number }): string {
  return adjustOklch(hex, { ...delta, h: 0 })
}

/**
 * Frost field wash: keep neutral lightness, adopt tint hue at capped chroma.
 * Naive mixOklch(ice, saturated tint) drifts cool (e.g. purple → cyan).
 */
export function tintWashOklch(neutralHex: string, tintHex: string, chromaFactor: number): string {
  const tint = hexToOklch(tintHex)
  const neutral = hexToOklch(neutralHex)
  if (!tint || !neutral) return neutralHex
  // Black/white/grey — no hue to borrow; keep frost neutral (avoid warm h=0 artifact).
  if (tint.C < 0.02) return neutralHex
  return oklchToHex({
    L: neutral.L,
    C: Math.min(0.1, tint.C * chromaFactor),
    h: tint.h,
  })
}

/** Relative luminance (sRGB) for WCAG contrast. */
export function relativeLuminance(hex: string): number {
  const rgb = hexToRgb(hex)
  if (!rgb) return 0
  const [r, g, b] = [rgb.r, rgb.g, rgb.b].map((c) => {
    const s = c / 255
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

export function contrastRatio(hexA: string, hexB: string): number {
  const l1 = relativeLuminance(hexA)
  const l2 = relativeLuminance(hexB)
  const lighter = Math.max(l1, l2)
  const darker = Math.min(l1, l2)
  return (lighter + 0.05) / (darker + 0.05)
}
