/** SVG point strings for rink glyph container shapes. */

export function glyphContainerRadius(ghost: boolean): number {
  return ghost ? 8 : 7
}

export function glyphSquareHalf(ghost: boolean): number {
  return ghost ? 7 : 5
}

export function trianglePoints(cx: number, cy: number, r: number): string {
  return `${cx},${cy - r} ${cx + r},${cy + r * 0.75} ${cx - r},${cy + r * 0.75}`
}

export function invertedTrianglePoints(cx: number, cy: number, r: number): string {
  return `${cx},${cy + r} ${cx + r},${cy - r * 0.75} ${cx - r},${cy - r * 0.75}`
}

export function diamondPoints(cx: number, cy: number, r: number): string {
  return `${cx},${cy - r} ${cx + r},${cy} ${cx},${cy + r} ${cx - r},${cy}`
}

export function regularPolygonPoints(
  cx: number,
  cy: number,
  radius: number,
  sides: number,
  rotation = -Math.PI / 2,
): string {
  const coords: string[] = []
  for (let i = 0; i < sides; i++) {
    const angle = rotation + (2 * Math.PI * i) / sides
    coords.push(`${cx + radius * Math.cos(angle)},${cy + radius * Math.sin(angle)}`)
  }
  return coords.join(' ')
}

export function starPoints(
  cx: number,
  cy: number,
  outerR: number,
  innerR = outerR * 0.42,
  points = 5,
): string {
  const coords: string[] = []
  const rotation = -Math.PI / 2
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR
    const angle = rotation + (Math.PI * i) / points
    coords.push(`${cx + r * Math.cos(angle)},${cy + r * Math.sin(angle)}`)
  }
  return coords.join(' ')
}
