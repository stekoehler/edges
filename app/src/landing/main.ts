/**
 * The reel: one scroll position drives the whole page.
 *
 * The stage is sticky inside a tall section, so scroll distance through that section is a
 * timeline. This module's only job is to turn that distance into a handful of normalised custom
 * properties on `[data-stage]`; landing.css maps them onto transforms, opacity and the stroke
 * reveal. Nothing here touches individual traces or panes per frame.
 *
 * Deliberately framework-free — a cold visitor downloads a marketing page, not the Studio bundle.
 */

import './landing.css'
import programTraceSvg from './generated/program-trace.svg?raw'

const REDUCED_MOTION = window.matchMedia('(prefers-reduced-motion: reduce)').matches
/** Below this the layout stacks (see landing.css) and the reel would have nowhere to play. */
const STACKED = window.matchMedia('(max-width: 900px)')

/** How far the mark writes itself on load, before scroll takes over. Measured against the path:
 *  the lead-in runs to f≈0.082, where the "e" loop begins — so at rest the mark sits exactly at
 *  the start of the e stroke. */
const TEASER = 0.08
const TEASER_MS = 1500
const TEASER_DELAY_MS = 260

/** Must match the `transform` attribute on the refracted field copy in index.html. */
const REFRACT_SCALE = 1.55

/**
 * The reel's cue sheet: each act's [start, end] on the 0–1 scroll timeline. Overlaps are
 * deliberate — the sheet starts arriving before the mark has finished leaving.
 */
const CUES = {
  draw: [0.0, 0.17],
  markOut: [0.15, 0.25],
  sheet: [0.18, 0.32],
  trace: [0.35, 0.56],
  desk: [0.6, 0.72],
  p0: [0.62, 0.71],
  p1: [0.67, 0.76],
  p2: [0.72, 0.81],
  p3: [0.77, 0.86],
  cta: [0.9, 0.98],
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

/**
 * The program's traces carry `data-start` (their position in the music, 0–1) from the generator.
 * Promoting it to a CSS variable lets the stylesheet stagger the draw with no per-frame JS: the
 * program lays itself down in the order the skater performs it.
 */
function initRink(): void {
  const host = document.querySelector<HTMLElement>('[data-rink-host]')
  if (!host) return
  host.innerHTML = programTraceSvg

  for (const el of host.querySelectorAll<SVGElement>('.trace, .marker')) {
    el.style.setProperty('--s', el.getAttribute('data-start') ?? '0')
  }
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

function initReel(): void {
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

  const paint = (t: number, drawFloor = 0): void => {
    const draw = Math.max(drawFloor, cue(t, CUES.draw))
    const markOut = cue(t, CUES.markOut)

    // The wordmark's displacement + specular filters keep rasterising while merely transparent.
    // Once it has fully receded, drop it out of rendering; bring it back on the way up.
    mark?.classList.toggle('is-spent', markOut >= 1)

    stage.style.setProperty('--mark-out', markOut.toFixed(4))
    stage.style.setProperty('--sheet', easeOut(cue(t, CUES.sheet)).toFixed(4))
    stage.style.setProperty('--trace', cue(t, CUES.trace).toFixed(4))
    stage.style.setProperty('--desk', easeOut(cue(t, CUES.desk)).toFixed(4))
    stage.style.setProperty('--p0', easeOut(cue(t, CUES.p0)).toFixed(4))
    stage.style.setProperty('--p1', easeOut(cue(t, CUES.p1)).toFixed(4))
    stage.style.setProperty('--p2', easeOut(cue(t, CUES.p2)).toFixed(4))
    stage.style.setProperty('--p3', easeOut(cue(t, CUES.p3)).toFixed(4))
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
  window.addEventListener('resize', onScroll, { passive: true })
}

initRink()
initTopbar()
initReel()
