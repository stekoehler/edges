/**
 * The reel: one scroll position drives the whole page.
 *
 * The stage is sticky inside a tall section, so scroll distance through that section is a
 * timeline. This module turns that distance into a handful of normalised custom properties on
 * `[data-stage]`; landing.css maps them onto transforms, opacity and the stroke reveal.
 *
 * The one thing CSS cannot do is the opening: the page starts on a field of decorative ice
 * tracings that morph into the program's real glide paths. Interpolating path geometry needs a
 * lerp per control point, so those seven paths — and only those — are written per frame. Every
 * other element in the reel is still a pure function of the custom properties.
 *
 * Deliberately framework-free — a cold visitor downloads a marketing page, not the Studio bundle.
 */

import './landing.css'
import programTraceSvg from './generated/program-trace.svg?raw'

const REDUCED_MOTION = window.matchMedia('(prefers-reduced-motion: reduce)').matches
/** Below this the layout stacks (see landing.css) and the reel would have nowhere to play. */
const STACKED = window.matchMedia('(max-width: 900px)')

/** How far the mark writes itself on load, before scroll takes over.
 *
 *  At rest the blade has only just entered the ice: the reveal front sits at the very start of the
 *  stroke, well before the "e". The mask brush is 60 units wide on a 2326-unit path, so it reveals
 *  ~0.013 further than the front — resting any later than this and the letterform is already
 *  half-written, which reads as an animation that failed rather than one waiting to be asked. */
const TEASER = 0.02
const TEASER_MS = 1200
const TEASER_DELAY_MS = 260

/** Must match the `transform` attribute on the refracted field copy in index.html. */
const REFRACT_SCALE = 1.55

/**
 * The reel's cue sheet: each act's [start, end] on the 0–1 scroll timeline. Overlaps are
 * deliberate — the sheet starts arriving before the mark has finished leaving, and the program
 * starts drawing while the sheet is still resolving, so the rink and its glide paths read as one
 * event rather than two.
 */
const CUES = {
  draw: [0.0, 0.12],
  markOut: [0.12, 0.19],
  /** The signature move: the decorative field swirling into the program's real glide paths. Given
   *  more travel than anything else in the reel — roughly two screens of scroll. */
  morph: [0.13, 0.38],
  /** The sheet materialises *under* the paths while they are still swirling — heavily overlapped
   *  on purpose. Run after the morph instead and there is a long window of fully-coloured program
   *  paths floating on an empty field, which is exactly the "messy" reading this replaced. */
  sheet: [0.18, 0.4],
  /** The rest of the program, drawn on in the order the skater performs it. */
  trace: [0.42, 0.64],
  /** The grid opens: side columns and top/bottom strips grow from zero. */
  desk: [0.68, 0.78],
  p0: [0.68, 0.76],
  p1: [0.71, 0.79],
  p2: [0.74, 0.82],
  p3: [0.77, 0.85],
  /** The desk pans up and a fourth row rises under the Timeline with the trust argument. */
  trust: [0.88, 0.95],
  cta: [0.96, 1.0],
} as const

function clamp01(value: number): number {
  return value < 0 ? 0 : value > 1 ? 1 : value
}

/** Ease-out cubic — decelerates like a blade running out of speed. */
function easeOut(t: number): number {
  return 1 - Math.pow(1 - t, 3)
}

/** Normalised progress of `t` across a cue's window. */
function cue(t: number, [from, to]: readonly [number, number]): number {
  return clamp01((t - from) / (to - from))
}

/** An ambient trace and its two shapes: the sweep the page opens on, and the path it really is. */
interface Morph {
  el: SVGPathElement
  from: Float64Array
  to: Float64Array
}

const NUMBER = /-?\d*\.?\d+(?:e[-+]?\d+)?/gi

/** The sheet's own centreline in rink units — the axis the opening sweeps are stretched about. */
const RINK_MID_X = 600

/** How far past the frame the field bleeds, so no sweep ever visibly ends on screen. */
const SWEEP_BLEED = 1.08


/** `M x y (C ×6)*n` → a flat coordinate array. Returns null for anything else. */
function coords(d: string | null): Float64Array | null {
  if (!d) return null
  const found = d.match(NUMBER)
  if (!found || found.length < 8 || (found.length - 2) % 6 !== 0) return null
  return Float64Array.from(found, Number)
}

function toPathData(values: Float64Array): string {
  let d = `M ${values[0].toFixed(1)} ${values[1].toFixed(1)}`
  for (let i = 2; i < values.length; i += 6) {
    d +=
      ` C ${values[i].toFixed(1)} ${values[i + 1].toFixed(1)}` +
      ` ${values[i + 2].toFixed(1)} ${values[i + 3].toFixed(1)}` +
      ` ${values[i + 4].toFixed(1)} ${values[i + 5].toFixed(1)}`
  }
  return d
}

/**
 * The program's traces carry `data-start` (their position in the music, 0–1) from the generator.
 * Promoting it to a CSS variable lets the stylesheet stagger the draw with no per-frame JS: the
 * program lays itself down in the order the skater performs it.
 *
 * Ambient traces additionally carry `data-d0`, the decorative sweep they start as. The generator
 * emits it with the same number of cubic segments as the real path, which is what makes the morph
 * a straight lerp — but a mismatch would produce garbage geometry rather than an error, so a path
 * whose two shapes don't line up is simply left alone at its real size.
 */
function initRink(): Morph[] {
  const host = document.querySelector<HTMLElement>('[data-rink-host]')
  if (!host) return []
  host.innerHTML = programTraceSvg

  for (const el of host.querySelectorAll<SVGElement>('.trace, .marker')) {
    el.style.setProperty('--s', el.getAttribute('data-start') ?? '0')
  }

  const morphs: Morph[] = []
  for (const el of host.querySelectorAll<SVGPathElement>('.trace[data-d0]')) {
    const from = coords(el.getAttribute('data-d0'))
    const to = coords(el.getAttribute('d'))
    if (!from || !to || from.length !== to.length) continue
    morphs.push({ el, from, to })
  }
  return morphs
}

/** Top bar appears once the reel has been scrolled past. */
function initTopbar(): void {
  const bar = document.querySelector<HTMLElement>('[data-topbar]')
  const reel = document.querySelector<HTMLElement>('[data-reel]')
  if (!bar || !reel || !('IntersectionObserver' in window)) return

  const observer = new IntersectionObserver(
    ([entry]) => bar.classList.toggle('is-visible', !entry.isIntersecting),
    { rootMargin: '-72px 0px 0px 0px' },
  )
  observer.observe(reel)
}

function initReel(morphs: Morph[]): void {
  const reel = document.querySelector<HTMLElement>('[data-reel]')
  const stage = document.querySelector<HTMLElement>('[data-stage]')
  const svg = document.querySelector<SVGSVGElement>('[data-hero-svg]')
  const refract = document.querySelector<SVGGElement>('[data-refract]')
  if (!reel || !stage || !svg) return

  // The stacked fallback shows every act at rest; driving it would fight the stylesheet.
  if (REDUCED_MOTION || STACKED.matches) return


  let teaserStart = 0
  let teaserDone = false
  let frame = 0
  let running = false

  /** Scroll progress through the reel's sticky travel, 0–1. */
  const timeline = (): number => {
    const travel = Math.max(1, reel.offsetHeight - window.innerHeight)
    return clamp01((window.scrollY - reel.offsetTop) / travel)
  }

  const mark = document.querySelector<HTMLElement>('.layer-mark')

  /** Last morph position written, so a scroll that doesn't move the sheet writes no geometry. */
  let morphed = -1

  /**
   * How far the sweeps are stretched about the sheet's centreline so the field spans the frame.
   * Measured, not baked in: the sheet is capped at ~1460px on screen however wide the display is,
   * so the stretch is what keeps the field full-bleed on a large monitor without painting far
   * outside the frame on a small one.
   */
  let sweepScale = 1
  const measureSweep = (): void => {
    const rink = document.querySelector('.rink-svg-host svg')?.getBoundingClientRect()
    if (!rink || rink.width <= 0) return
    const next = Math.max(1, (window.innerWidth * SWEEP_BLEED) / rink.width)
    if (next === sweepScale) return
    sweepScale = next
    morphed = -1 // geometry is stale — force the next paint to rewrite it
  }

  /**
   * How far the opening sweeps are stretched about the sheet's centreline so the field covers the
   * viewport — recomputed from the sheet's on-screen width, never baked into the geometry.
   *
   * The sheet is capped at ~1460px on screen however wide the display is. Authoring a span wide
   * enough for a large monitor therefore means painting several thousand pixels past the edges of
   * a smaller one, and a composited layer far wider than the viewport is exactly what an older GPU
   * declines to rasterise in full — it cuts the layer at its texture limit, which shows up as a
   * hard vertical edge on one side. Stretching to the measured viewport keeps the painted area at
   * roughly frame-size at every width, and makes the field reach the edges everywhere.
   */

  /**
   * The decorative field becoming the program: at 0 every ambient trace is its sweep, at 1 it is
   * exactly the path the skater takes.
   *
   * `p` is the raw cue, not the eased one, because each line is given its own slice of it: they
   * land one after another rather than all at once. Synchronised, the halfway frame is seven paths
   * all at their own arbitrary midpoint — legible as nothing. Staggered, some lines are still calm
   * sweeps while others have already found their place, which is what reads as movement.
   *
   * Rounded to 1/500th so the tail of an eased curve stops re-rendering identical geometry.
   */
  const MORPH_STEP = 0.055
  const applyMorph = (p: number): void => {
    const q = Math.round(p * 500) / 500
    if (q === morphed) return
    morphed = q
    const window_ = 1 - MORPH_STEP * Math.max(0, morphs.length - 1)
    for (let n = 0; n < morphs.length; n++) {
      const { el, from, to } = morphs[n]
      const at = easeOut(clamp01((q - MORPH_STEP * n) / window_))
      if (at >= 1) {
        el.setAttribute('d', toPathData(to))
        continue
      }
      const points = new Float64Array(from.length)
      for (let i = 0; i < from.length; i++) {
        // Even indices are x (`M x y` then `C x y x y x y`): the sweep's x is stretched about the
        // centreline, its y is not — the field's vertical band stays as tight as it is authored.
        const start = i % 2 === 0 ? RINK_MID_X + (from[i] - RINK_MID_X) * sweepScale : from[i]
        points[i] = start + (to[i] - start) * at
      }
      el.setAttribute('d', toPathData(points))
    }
  }

  const paint = (t: number, drawFloor = 0): void => {
    const draw = Math.max(drawFloor, cue(t, CUES.draw))
    const markOut = cue(t, CUES.markOut)
    const trust = easeOut(cue(t, CUES.trust))
    // The wordmark's displacement + specular filters keep rasterising while merely transparent.
    // It now parks above the desk instead of leaving, so this fires only once the desk has panned
    // it off the top for good; it comes back on the way up.
    mark?.classList.toggle('is-spent', trust >= 1)
    applyMorph(cue(t, CUES.morph))

    stage.style.setProperty('--mark-out', markOut.toFixed(4))
    stage.style.setProperty('--sheet', easeOut(cue(t, CUES.sheet)).toFixed(4))
    stage.style.setProperty('--trace', cue(t, CUES.trace).toFixed(4))
    stage.style.setProperty('--desk', easeOut(cue(t, CUES.desk)).toFixed(4))
    stage.style.setProperty('--p0', easeOut(cue(t, CUES.p0)).toFixed(4))
    stage.style.setProperty('--p1', easeOut(cue(t, CUES.p1)).toFixed(4))
    stage.style.setProperty('--p2', easeOut(cue(t, CUES.p2)).toFixed(4))
    stage.style.setProperty('--p3', easeOut(cue(t, CUES.p3)).toFixed(4))
    stage.style.setProperty('--trust', trust.toFixed(4))
    stage.style.setProperty('--cta', easeOut(cue(t, CUES.cta)).toFixed(4))

    svg.style.setProperty('--draw', draw.toFixed(4))
    // Nothing below is visible once the mark is spent, and both are filter-backed.
    if (!refract || markOut >= 1) return
    // Cheap parallax on the refracted copy: the field slides behind the glass as it writes.
    // Transforming the copy is compositor work; re-running the displacement filter would not be.
    // Base scale must match the element's own transform attribute or the first frame jumps.
    refract.style.transform =
      `scale(${(REFRACT_SCALE + draw * 0.12).toFixed(3)}) ` +
      `translate(${(draw * -34).toFixed(1)}px, ${(draw * 18).toFixed(1)}px)`
  }

  /** On load the mark writes itself as far as TEASER, so a visitor who never scrolls sees a
   *  legible — and visibly unfinished — wordmark. That incompleteness is the invitation. */
  const step = (now: number): void => {
    if (!teaserStart) teaserStart = now
    const p = clamp01((now - teaserStart - TEASER_DELAY_MS) / TEASER_MS)
    paint(timeline(), easeOut(p) * TEASER)

    if (p < 1) {
      frame = requestAnimationFrame(step)
    } else {
      frame = 0
      teaserDone = true
    }
  }

  const onScroll = (): void => {
    if (!running) return
    // Once the load teaser has finished, scroll owns every value outright.
    if (teaserDone) paint(timeline(), TEASER)
    else if (!frame) frame = requestAnimationFrame(step)
  }

  /**
   * Deferred until the page is actually visible: rAF does not fire in a hidden tab, so starting
   * blind would leave the stage on its initial (empty) frame until the visitor focused it.
   */
  const begin = (): void => {
    if (running) return
    running = true
    // Only here — with a driver actually about to run — is it safe for the stylesheet to hide
    // anything. Set any earlier and a tab that loads hidden shows an empty stage until focus.
    document.documentElement.classList.add('js-reel')
    // Only now is the sheet at its reel size, which is what the stretch is measured against.
    measureSweep()
    paint(timeline())
    frame = requestAnimationFrame(step)
  }

  if (document.visibilityState === 'visible') {
    begin()
  } else {
    document.addEventListener('visibilitychange', function onVisible() {
      if (document.visibilityState !== 'visible') return
      document.removeEventListener('visibilitychange', onVisible)
      begin()
    })
  }

  window.addEventListener('scroll', onScroll, { passive: true })
  window.addEventListener(
    'resize',
    () => {
      measureSweep()
      onScroll()
    },
    { passive: true },
  )
}

/**
 * A coach who arrives here holding a program someone sent her.
 *
 * This is the likeliest wrong door — the note said "edges-studio.com", so she lands on the
 * marketing page with the file in hand and nothing here knows files exist. Dropping it should
 * carry her through rather than dead-end. Same stash-and-navigate handoff as `/open`, and the same
 * guarantee: the bytes go into this browser's own storage and nowhere else.
 *
 * Loaded lazily so a visitor who is only reading the page never downloads the receive path.
 */
function initProgramDrop(): void {
  let armed = false

  const arm = async (file: File) => {
    if (armed) return
    armed = true
    try {
      const { stashIncomingProgram } = await import(
        '../lib/document/storage/incomingProgram'
      )
      const bytes = new Uint8Array(await file.arrayBuffer())
      await stashIncomingProgram(bytes, file.name)
      window.location.assign('/studio/')
    } catch {
      armed = false
      // Nothing to show on a page with no status line — send her to the surface built for this,
      // which can explain itself properly.
      window.location.assign('/open')
    }
  }

  void import('../lib/receive/programDrop').then(({ installProgramDropTarget }) => {
    installProgramDropTarget(document.body, {
      onFile: (file) => void arm(file),
      onDragChange: (active) => {
        document.body.dataset.programDrop = active ? 'true' : 'false'
      },
      onReject: () => {
        window.location.assign('/open')
      },
    })
  })
}

initTopbar()
initReel(initRink())
initProgramDrop()
