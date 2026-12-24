/** The wordmark writing itself once on load, with a glint riding the blade. */

const DELAY_MS = 250
const WRITE_MS = 2100

/** Quick through the middle, settling into the last stroke. */
function ease(t: number): number {
  return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2.4) / 2
}

export function writeMark(svg: SVGSVGElement, onDone: () => void): void {
  const centreline = svg.querySelector<SVGPathElement>('#wm')
  const glint = svg.querySelector<SVGGElement>('[data-glint]')
  const length = centreline?.getTotalLength() ?? 0
  let start = 0

  const frame = (now: number): void => {
    if (!start) start = now
    const t = Math.min(1, Math.max(0, (now - start - DELAY_MS) / WRITE_MS))
    const drawn = ease(t)
    svg.style.setProperty('--draw', drawn.toFixed(4))
    if (centreline && glint) {
      const tip = centreline.getPointAtLength(drawn * length)
      glint.setAttribute('transform', `translate(${tip.x.toFixed(1)} ${tip.y.toFixed(1)})`)
      glint.style.opacity = t <= 0 || t >= 1 ? '0' : String(Math.min(1, t * 12, (1 - t) * 8))
    }
    if (t < 1) requestAnimationFrame(frame)
    else onDone()
  }
  svg.style.setProperty('--draw', '0')
  requestAnimationFrame(frame)
}
