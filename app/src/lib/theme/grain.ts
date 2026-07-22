/** Tiled SVG noise for material grain (default off). */

const GRAIN_SIZE = 64

export function grainSvgDataUri(seed = 0): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${GRAIN_SIZE}" height="${GRAIN_SIZE}">
  <filter id="n"><feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="4" seed="${seed}" stitchTiles="stitch"/></filter>
  <rect width="100%" height="100%" filter="url(#n)" opacity="0.55"/>
</svg>`
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`
}

export function grainOpacity(strength: number): number {
  if (strength <= 0) return 0
  return Math.round(Math.min(0.12, strength * 1.8) * 1000) / 1000
}
