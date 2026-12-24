/**
 * The reel: one scroll position drives the whole page.
 *
 * The stage is sticky inside a tall section, so scroll distance through that section is a
 * timeline. This module turns that distance into a handful of normalised custom properties on
 * `[data-stage]`; landing.css maps them onto transforms, opacity and the stroke reveal.
 *
 * Two things CSS cannot do. The opening field of decorative ice tracings morphs into the program's
 * real glide paths, which needs a lerp per control point. And once the desk is built, the program
 * is skated: skate.ts says where the skater is, skateView.ts and panes.ts show it. Everything else
 * is a pure function of the custom properties.
 *
 * Deliberately framework-free — a cold visitor downloads a marketing page, not the Studio bundle.
 */

import './landing.css'
import programTraceSvg from './generated/program-trace.svg?raw'
import performanceData from './generated/program-performance.json'
import { writeMark } from './markIntro'
import { createPanes } from './panes'
import { buildPacing, coords, poseAt, type Performance } from './skate'
import { createSkateView } from './skateView'

const PERFORMANCE = performanceData as Performance

const REDUCED_MOTION = window.matchMedia('(prefers-reduced-motion: reduce)').matches
/** Below this the layout stacks (see landing.css) and the reel would have nowhere to play. */
const STACKED = window.matchMedia('(max-width: 900px)')

/** How quickly the skater catches up with the scroll position: a mouse wheel moves in steps, a
 *  blade doesn't. */
const GLIDE_MS = 140
/** A spin keeps turning when the visitor stops to look, but not forever. */
const IDLE_MS = 5000

/** Must match the `transform` attribute on the refracted field copy in index.html. */
const REFRACT_SCALE = 1.55

/**
 * The reel's cue sheet: each act's [start, end] on the 0–1 scroll timeline. Overlaps are
 * deliberate — the sheet starts arriving before the mark has finished leaving, and the program
 * starts drawing while the sheet is still resolving, so the rink and its glide paths read as one
 * event rather than two.
 */
const CUES = {
  markOut: [0.02, 0.09],
  /** The signature move: the decorative field swirling into the program's real glide paths. */
  morph: [0.03, 0.24],
  /** The sheet materialises *under* the paths while they are still swirling — heavily overlapped
   *  on purpose. Run after the morph instead and there is a long window of fully-coloured program
   *  paths floating on an empty field, which is exactly the "messy" reading this replaced. */
  sheet: [0.09, 0.25],
  /** The rest of the program, drawn on in the order the skater performs it. */
  trace: [0.24, 0.35],
  /** The grid opens: side columns and top/bottom strips grow from zero. */
  desk: [0.36, 0.44],
  p0: [0.36, 0.42],
  p1: [0.375, 0.435],
  p2: [0.39, 0.45],
  p3: [0.405, 0.465],
  /** The drawn program sits back to a plan, ready to be skated over. */
  live: [0.45, 0.48],
  /** The program performed from first beat to last. The longest act by far. */
  skate: [0.475, 0.82],
  /** The panel's components arrive and the total lands. */
  finish: [0.82, 0.86],
  /** The desk pans up and a fourth row rises under the Timeline with the trust argument. */
  trust: [0.885, 0.935],
  cta: [0.95, 0.975],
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

/** The sheet's own centreline in rink units — the axis the opening sweeps are stretched about. */
const RINK_MID_X = 600

/** How far past the frame the field bleeds, so no sweep ever visibly ends on screen. */
const SWEEP_BLEED = 1.08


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

/** On the stacked page the bar takes over once the hero has been scrolled past. */
function initStackedTopbar(): void {
  const bar = document.querySelector<HTMLElement>('[data-topbar]')
  const hero = document.querySelector<HTMLElement>('.layer-mark')
  if (!bar || !hero || !('IntersectionObserver' in window)) return
  new IntersectionObserver(([entry]) => bar.classList.toggle('is-visible', !entry.isIntersecting)).observe(hero)
}

interface Skating {
  /** Where the scroll position wants the skater to be, and how far the final score has landed. */
  seek(progress: number, finish: number): void
}

/**
 * Drives the skater towards the scroll position. Runs its own frames only while there is something
 * left to move: the glide to the new position, spray in the air, or a spin still turning.
 */
function initSkating(): Skating | null {
  const host = document.querySelector<HTMLElement>('[data-rink-host]')
  const panes = createPanes(PERFORMANCE)
  // At rest the panes show the finished program, and the builder its biggest element.
  const showpiece = PERFORMANCE.elements.reduce((a, b) => (b.value > a.value ? b : a))
  panes?.show(PERFORMANCE.duration, 1, poseAt(PERFORMANCE, [], showpiece.start))
  const view = host && !REDUCED_MOTION && !STACKED.matches ? createSkateView(host, PERFORMANCE) : null
  if (!view) return null

  const pacing = buildPacing(PERFORMANCE)
  let shown = 0
  let target = 0
  let finish = 0
  let frame = 0
  let last = 0
  let soughtAt = 0

  const tick = (now: number): void => {
    frame = 0
    const dt = last ? Math.min(250, now - last) : 16
    last = now
    shown += (target - shown) * (1 - Math.exp(-dt / GLIDE_MS))
    if (Math.abs(target - shown) < 0.0002) shown = target

    const sec = pacing.timeAt(shown)
    let moving = false
    if (shown > 0) moving = view.paint(sec, now)
    else view.clear()
    // Every element is long scored by now; waiting for the last pixel would hold up the total.
    panes?.show(sec, shown > 0.995 ? finish : 0, poseAt(PERFORMANCE, [], sec))

    if (shown !== target || (moving && now - soughtAt < IDLE_MS)) frame = requestAnimationFrame(tick)
    else last = 0
  }

  return {
    seek(progress, finished) {
      target = progress
      finish = finished
      soughtAt = performance.now()
      if (!frame) frame = requestAnimationFrame(tick)
    },
  }
}

function initReel(morphs: Morph[], skating: Skating | null): void {
  const reel = document.querySelector<HTMLElement>('[data-reel]')
  const stage = document.querySelector<HTMLElement>('[data-stage]')
  const svg = document.querySelector<SVGSVGElement>('[data-hero-svg]')
  const refract = document.querySelector<SVGGElement>('[data-refract]')
  if (!reel || !stage || !svg) return

  // The stacked fallback shows every act at rest; driving it would fight the stylesheet.
  if (REDUCED_MOTION || STACKED.matches) {
    initStackedTopbar()
    return
  }

  let running = false

  /** Scroll progress through the reel's sticky travel, 0–1. */
  const timeline = (): number => {
    const travel = Math.max(1, reel.offsetHeight - window.innerHeight)
    return clamp01((window.scrollY - reel.offsetTop) / travel)
  }

  const mark = document.querySelector<HTMLElement>('.layer-mark')
  const closing = document.querySelector<HTMLElement>('[data-cta]')
  const topbar = document.querySelector<HTMLElement>('[data-topbar]')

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

  const paint = (t: number): void => {
    const markOut = cue(t, CUES.markOut)
    // The hero mark hands over to the bar's: the mark never leaves, it just stops being the hero.
    // Spent, its displacement and specular filters stop rasterising and its button can't be hit.
    mark?.classList.toggle('is-spent', markOut >= 1)
    topbar?.classList.toggle('is-visible', markOut > 0.55)
    applyMorph(cue(t, CUES.morph))
    skating?.seek(cue(t, CUES.skate), cue(t, CUES.finish))

    stage.style.setProperty('--mark-out', markOut.toFixed(4))
    stage.style.setProperty('--sheet', easeOut(cue(t, CUES.sheet)).toFixed(4))
    stage.style.setProperty('--trace', cue(t, CUES.trace).toFixed(4))
    stage.style.setProperty('--live', cue(t, CUES.live).toFixed(4))
    stage.style.setProperty('--desk', easeOut(cue(t, CUES.desk)).toFixed(4))
    stage.style.setProperty('--p0', easeOut(cue(t, CUES.p0)).toFixed(4))
    stage.style.setProperty('--p1', easeOut(cue(t, CUES.p1)).toFixed(4))
    stage.style.setProperty('--p2', easeOut(cue(t, CUES.p2)).toFixed(4))
    stage.style.setProperty('--p3', easeOut(cue(t, CUES.p3)).toFixed(4))
    stage.style.setProperty('--trust', easeOut(cue(t, CUES.trust)).toFixed(4))
    const cta = cue(t, CUES.cta)
    stage.style.setProperty('--cta', easeOut(cta).toFixed(4))
    // Laid over the rink the whole time: it must not take clicks before it can be seen.
    closing?.classList.toggle('is-live', cta > 0)

    // Cheap parallax on the refracted copy: the field slides behind the glass as the mark recedes.
    // Base scale must match the element's own transform attribute or the first frame jumps.
    if (refract && markOut < 1) {
      refract.style.transform =
        `scale(${(REFRACT_SCALE + markOut * 0.12).toFixed(3)}) ` +
        `translate(${(markOut * -34).toFixed(1)}px, ${(markOut * 18).toFixed(1)}px)`
    }
  }

  const onScroll = (): void => {
    if (running) paint(timeline())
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
    const at = timeline()
    paint(at)
    // Reloaded further down the page: the mark is out of sight, so it is simply already written.
    if (at < CUES.markOut[0]) writeMark(svg, () => stage.classList.add('is-written'))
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

const morphs = initRink()
initReel(morphs, initSkating())
initProgramDrop()
