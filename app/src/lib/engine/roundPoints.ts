/** ISU rounding: half away from zero, tolerant of binary float noise (e.g. 1.425 → 1.43). */
export function roundPoints(value: number): number {
  return (Math.sign(value) * Math.floor(Math.abs(value) * 100 + 0.5 + 1e-7)) / 100
}
