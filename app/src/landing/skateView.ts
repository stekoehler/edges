/**
 * Draws the skate-through on the rink: the lit path behind the skater, the skater, and the ice that
 * flies off a landing. Position always follows from the program second it is given, so scrubbing
 * back and forth is exact; only the spray and the floating points run on the clock.
 */

import { buildTrack, legProgress, poseAt, type Performance, type Point, type Pose, type Track } from './skate'

const SVG_NS = 'http://www.w3.org/2000/svg'
const SHEET_W = 1200
const SHEET_H = 600

/** Room around the sheet for spray and jump height, in CSS px. */
const BLEED = 48
/** Sharp enough on a Retina display without quadrupling the fill cost on an older GPU. */
const MAX_DPR = 1.5
const MAX_PARTICLES = 140

const ICE_BLUE = '50, 173, 230'
const TEAL = '0, 199, 190'
const DEEP = '10, 78, 140'

/** Program seconds of path the comet tail covers. */
const TAIL_SEC = 5.5
const TAIL_STEPS = 40
/** [where the stroke starts along the tail, glow width, core width] */
const TAIL_LAYERS: readonly (readonly [number, number, number])[] = [
  [0, 7, 1.4],
  [0.25, 10, 2],
  [0.5, 14, 2.6],
  [0.7, 18, 3.2],
  [0.86, 20, 3.8],
]

interface Particle extends Point {
  vx: number
  vy: number
  born: number
  life: number
  size: number
  color: string
}

interface Ring extends Point {
  born: number
  life: number
  reach: number
}

interface Points extends Point {
  born: number
  text: string
}

export interface SkateView {
  /** Paint the program at `sec`. Returns true while something is still moving on its own. */
  paint(sec: number, now: number): boolean
  clear(): void
}

export function createSkateView(host: HTMLElement, perf: Performance): SkateView | null {
  const svg = host.querySelector('svg')
  const traces = [...host.querySelectorAll<SVGPathElement>('.trace')]
  const markers = host.querySelector('.markers')
  if (!svg || !markers || traces.length === 0) return null

  // Read before the opening morph rewrites `d`, or the tracks would follow the decorative field.
  const tracks: (Track | null)[] = traces.map((t) => buildTrack(t.getAttribute('d')))

  const lit = document.createElementNS(SVG_NS, 'g')
  lit.setAttribute('class', 'skated')
  const litPaths = traces.map((trace) => {
    const path = document.createElementNS(SVG_NS, 'path')
    path.setAttribute('d', trace.getAttribute('d') ?? '')
    path.setAttribute('pathLength', '1')
    path.dataset.kind = trace.dataset.kind
    path.style.setProperty('--kind-c', trace.style.getPropertyValue('--kind-c'))
    lit.append(path)
    return path
  })
  svg.insertBefore(lit, markers)

  const scored = [...host.querySelectorAll<SVGGElement>('.marker[data-kind="element"]')]

  const canvas = document.createElement('canvas')
  canvas.className = 'skate-canvas'
  canvas.setAttribute('aria-hidden', 'true')
  host.append(canvas)
  const ctx = canvas.getContext('2d')
  if (!ctx) return null

  let width = 0
  let height = 0
  let resized = false
  new ResizeObserver(([entry]) => {
    width = entry.contentRect.width
    height = entry.contentRect.height
    resized = true
  }).observe(host)

  let scale = 1
  let offsetX = 0
  let offsetY = 0
  const fit = (): void => {
    resized = false
    const dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR)
    canvas.width = Math.round((width + BLEED * 2) * dpr)
    canvas.height = Math.round((height + BLEED * 2) * dpr)
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    // The SVG letterboxes its sheet inside the host; the canvas has to land on the same sheet.
    scale = Math.min(width / SHEET_W, height / SHEET_H)
    offsetX = BLEED + (width - SHEET_W * scale) / 2
    offsetY = BLEED + (height - SHEET_H * scale) / 2
  }
  const place = (p: Point): Point => ({ x: offsetX + p.x * scale, y: offsetY + p.y * scale })

  let particles: Particle[] = []
  let rings: Ring[] = []
  let points: Points[] = []

  const spray = (at: Point, heading: number, count: number, spread: number, force: number, now: number): void => {
    for (let i = 0; i < count && particles.length < MAX_PARTICLES; i++) {
      const angle = heading + (Math.random() - 0.5) * spread
      const speed = force * (0.25 + Math.random())
      particles.push({
        x: at.x,
        y: at.y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - force * 0.35,
        born: now,
        life: 520 + Math.random() * 520,
        size: 0.9 + Math.random() * 2,
        color: Math.random() < 0.28 ? TEAL : Math.random() < 0.5 ? DEEP : ICE_BLUE,
      })
    }
  }

  const headingFrom = (stop: number): number => {
    const from = perf.stops[stop]
    const track = from.leg === null ? null : tracks[from.leg]
    if (!track) return -Math.PI / 2
    const [a, b] = [track.at(0), track.at(0.08)]
    return Math.atan2(b.y - a.y, b.x - a.x)
  }

  /** Effects for everything finished since the last frame. A fast scroll only fires the last few. */
  const celebrate = (from: number, to: number, now: number): void => {
    for (const element of perf.elements.filter((e) => e.end > from && e.end <= to).slice(-2)) {
      const stop = perf.stops.findIndex((s) => Math.abs(s.end - element.end) < 0.01)
      if (stop < 0) continue
      const at = place(perf.stops[stop])
      const jump = element.kind === 'jump'
      spray(at, headingFrom(stop), jump ? 34 : 18, jump ? 1.5 : Math.PI * 2, jump ? 0.27 : 0.17, now)
      rings.push({ ...at, born: now, life: 720, reach: jump ? 46 : 60 })
      points.push({ x: at.x, y: at.y - 20, born: now, text: `+${element.value.toFixed(2)}` })
    }
    const bow = perf.stops[perf.stops.length - 1]
    if (bow.start + 1 > from && bow.start + 1 <= to) {
      const at = place(bow)
      spray(at, 0, 80, Math.PI * 2, 0.36, now)
      for (let i = 0; i < 3; i++) rings.push({ ...at, born: now + i * 150, life: 1100, reach: 90 + i * 70 })
    }
  }

  const drawTail = (sec: number): void => {
    const trail: Point[] = []
    for (let i = 0; i <= TAIL_STEPS; i++) {
      trail.push(place(poseAt(perf, tracks, Math.max(0, sec - TAIL_SEC * (1 - i / TAIL_STEPS)))))
    }
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    // Whole strokes of shrinking length laid over each other: it builds towards the skater without
    // the beads that separately capped segments leave.
    for (const [from, glow, core] of TAIL_LAYERS) {
      const start = Math.round(TAIL_STEPS * from)
      ctx.beginPath()
      ctx.moveTo(trail[start].x, trail[start].y)
      for (const at of trail.slice(start + 1)) ctx.lineTo(at.x, at.y)
      ctx.strokeStyle = `rgba(${ICE_BLUE}, 0.1)`
      ctx.lineWidth = glow
      ctx.stroke()
      ctx.strokeStyle = `rgba(${DEEP}, 0.24)`
      ctx.lineWidth = core
      ctx.stroke()
    }
  }

  const drawSpin = (at: Point, pose: Pose, now: number): void => {
    // Grows as the spin winds up, tightens as it finishes.
    const swell = Math.sin(Math.PI * Math.min(1, pose.phase * 1.1 + 0.06))
    const turn = pose.phase * Math.PI * 14 + now * 0.011
    for (let arm = 0; arm < 3; arm++) {
      ctx.beginPath()
      for (let i = 0; i <= 26; i++) {
        const f = i / 26
        const angle = turn + (arm * Math.PI * 2) / 3 - f * 3.6
        const reach = 6 + f * 36 * swell
        const x = at.x + Math.cos(angle) * reach
        const y = at.y + Math.sin(angle) * reach * 0.62
        if (i === 0) ctx.moveTo(x, y)
        else ctx.lineTo(x, y)
      }
      ctx.strokeStyle = `rgba(${arm === 1 ? TEAL : ICE_BLUE}, ${0.75 * swell})`
      ctx.lineWidth = 2
      ctx.stroke()
    }
  }

  const drawSkater = (at: Point, lift: number, turns: number): void => {
    const y = at.y - lift
    if (lift > 0.5) {
      // Left on the ice while the skater is in the air: the only cue that this is height.
      ctx.beginPath()
      ctx.ellipse(at.x, at.y, 9, 4, 0, 0, Math.PI * 2)
      ctx.fillStyle = `rgba(${DEEP}, 0.26)`
      ctx.fill()
      ctx.beginPath()
      ctx.ellipse(at.x, y, 15, 5.5, 0, turns, turns + 4.4)
      ctx.strokeStyle = `rgba(${TEAL}, 0.95)`
      ctx.lineWidth = 2
      ctx.stroke()
    }
    const halo = ctx.createRadialGradient(at.x, y, 2, at.x, y, 30)
    halo.addColorStop(0, `rgba(${ICE_BLUE}, 0.62)`)
    halo.addColorStop(0.45, `rgba(${TEAL}, 0.2)`)
    halo.addColorStop(1, `rgba(${TEAL}, 0)`)
    ctx.fillStyle = halo
    ctx.fillRect(at.x - 30, y - 30, 60, 60)
    ctx.beginPath()
    ctx.arc(at.x, y, 6, 0, Math.PI * 2)
    ctx.fillStyle = '#fff'
    ctx.fill()
    ctx.lineWidth = 2.6
    ctx.strokeStyle = `rgb(${DEEP})`
    ctx.stroke()
  }

  const drawEffects = (now: number, dt: number): void => {
    particles = particles.filter((p) => now - p.born < p.life)
    rings = rings.filter((r) => now - r.born < r.life)
    points = points.filter((p) => now - p.born < 1300)
    for (const p of particles) {
      p.x += p.vx * dt
      p.y += p.vy * dt
      p.vx *= Math.pow(0.996, dt)
      p.vy += 0.00055 * dt
      ctx.fillStyle = `rgba(${p.color}, ${0.9 * (1 - (now - p.born) / p.life)})`
      ctx.fillRect(p.x, p.y, p.size, p.size)
    }
    for (const r of rings) {
      const f = clampAge(now - r.born, r.life)
      if (f <= 0) continue
      const reach = r.reach * (1 - Math.pow(1 - f, 3))
      ctx.beginPath()
      ctx.ellipse(r.x, r.y, reach, reach * 0.62, 0, 0, Math.PI * 2)
      ctx.strokeStyle = `rgba(${ICE_BLUE}, ${0.75 * (1 - f)})`
      ctx.lineWidth = 2.4 * (1 - f) + 0.4
      ctx.stroke()
    }
    ctx.textAlign = 'center'
    ctx.font = '600 17px "Nunito Sans", system-ui, sans-serif'
    for (const p of points) {
      const f = clampAge(now - p.born, 1300)
      const y = p.y - 26 * (1 - Math.pow(1 - f, 3))
      const alpha = f < 0.6 ? 1 : 1 - (f - 0.6) / 0.4
      ctx.lineWidth = 5
      ctx.strokeStyle = `rgba(255, 255, 255, ${0.9 * alpha})`
      ctx.strokeText(p.text, p.x, y)
      ctx.fillStyle = `rgba(${DEEP}, ${alpha})`
      ctx.fillText(p.text, p.x, y)
    }
  }

  const written = new Array<number>(litPaths.length).fill(-1)
  let lastSec = 0
  let lastNow = 0
  let blank = true

  return {
    paint(sec, now) {
      if (resized) fit()
      const dt = Math.min(48, Math.max(0, now - lastNow))
      if (sec > lastSec) celebrate(lastSec, sec, now)
      lastSec = sec
      lastNow = now

      for (const [leg, progress] of legProgress(perf, sec)) {
        if (written[leg] === progress) continue
        written[leg] = progress
        litPaths[leg].style.strokeDashoffset = `${(1 - progress).toFixed(4)}px`
        // An undrawn stroke still paints its round cap; hide the path until the blade is on it.
        litPaths[leg].style.opacity = progress > 0 ? '1' : '0'
      }
      perf.elements.forEach((element, i) => {
        scored[i]?.classList.toggle('is-done', sec >= element.end)
      })

      const pose = poseAt(perf, tracks, sec)
      const stop = perf.stops[pose.stop]
      const at = place(pose)
      ctx.clearRect(0, 0, width + BLEED * 2, height + BLEED * 2)
      blank = false
      drawTail(sec)
      const spinning = !pose.gliding && stop.kind === 'spin' && pose.phase < 1
      if (spinning) drawSpin(at, pose, now)
      let lift = 0
      if (!pose.gliding && stop.kind === 'jump') {
        // One hop per jump of a combination, each a little lower than the last.
        const hops = (stop.code ?? '').split('+').length
        const hop = Math.min(hops - 1, Math.floor(pose.phase * hops))
        lift = Math.sin(Math.PI * Math.min(1, pose.phase * hops - hop)) * 34 * Math.pow(0.8, hop)
      }
      drawSkater(at, lift, pose.phase * Math.PI * 6)
      drawEffects(now, dt)
      return particles.length > 0 || rings.length > 0 || points.length > 0 || spinning
    },
    clear() {
      if (blank) return
      blank = true
      lastSec = 0
      particles = []
      rings = []
      points = []
      ctx.clearRect(0, 0, width + BLEED * 2, height + BLEED * 2)
      for (const path of litPaths) path.style.opacity = '0'
      written.fill(-1)
      for (const marker of scored) marker.classList.remove('is-done')
    },
  }
}

function clampAge(age: number, life: number): number {
  return Math.min(1, Math.max(0, age / life))
}
