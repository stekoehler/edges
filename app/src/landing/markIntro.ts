/** The wordmark writing itself once on load. */

const DELAY_MS = 250
const WRITE_MS = 2100

/** Quick through the middle, settling into the last stroke. */
function ease(t: number): number {
  return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2.4) / 2
}

export function writeMark(svg: SVGSVGElement): void {
  let start = 0
  const frame = (now: number): void => {
    if (!start) start = now
    const t = Math.min(1, Math.max(0, (now - start - DELAY_MS) / WRITE_MS))
    svg.style.setProperty('--draw', ease(t).toFixed(4))
    if (t < 1) requestAnimationFrame(frame)
  }
  svg.style.setProperty('--draw', '0')
  requestAnimationFrame(frame)
}
