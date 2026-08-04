/**
 * Landing page behaviour: the wordmark writes itself along its own stroke, the demo program's
 * real traces draw onto the rink, and sections settle in as they arrive.
 *
 * Deliberately framework-free — this page ships no Svelte and no app code, so a cold visitor
 * downloads a marketing page rather than the Studio bundle.
 */

import './landing.css'
import programTraceSvg from './generated/program-trace.svg?raw'

const REDUCED_MOTION = window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** How far the mark writes itself on load before handing over to scroll. */
const TEASER = 0.3
const DRAW_MS = 1500
const DRAW_DELAY_MS = 260

/** Must match the `transform` attribute on the refracted field copy in index.html. */
const REFRACT_SCALE = 1.55

function clamp01(value: number): number {
  return value < 0 ? 0 : value > 1 ? 1 : value
}

/** Ease-out cubic — decelerates into the final stroke like a blade running out of speed. */
function easeOut(t: number): number {
  return 1 - Math.pow(1 - t, 3)
}

/**
 * The hero: the mark is written by scrolling.
 *
 * The stage is sticky inside a tall section, so scroll distance through that section — not time —
 * is what drives `--draw`. It scrubs both ways: scrolling back up un-writes the stroke.
 *
 * On load the mark writes itself as far as TEASER and stops, so a visitor who never scrolls (a
 * forwarded link, a screenshot) still sees a legible mark, and it's visibly unfinished — which is
 * the invitation to scroll. Scroll then maps across the remaining range.
 */
function initHero(): void {
  const hero = document.querySelector<HTMLElement>('[data-hero]')
  const svg = document.querySelector<SVGSVGElement>('[data-hero-svg]')
  const refract = document.querySelector<SVGGElement>('[data-refract]')
  if (!hero || !svg) return

  if (REDUCED_MOTION) return

  let start = 0
  let teaserDone = false
  let frame = 0
  let running = false

  /** Scroll progress through the hero's sticky travel, 0–1. */
  const scrolled = (): number => {
    const travel = Math.max(1, hero.offsetHeight - window.innerHeight)
    return clamp01((window.scrollY - hero.offsetTop) / travel)
  }

  const paint = (draw: number): void => {
    svg.style.setProperty('--draw', draw.toFixed(4))
    if (!refract) return
    // Cheap parallax on the refracted copy: the field slides behind the glass as it writes.
    // Transforming the copy is compositor work; re-running the displacement filter would not be.
    // Base scale must match the element's own transform attribute or the first frame jumps.
    refract.style.transform =
      `scale(${(REFRACT_SCALE + draw * 0.12).toFixed(3)}) ` +
      `translate(${(draw * -34).toFixed(1)}px, ${(draw * 18).toFixed(1)}px)`
  }

  /** Scroll maps onto [TEASER, 1] so the very first scroll moves the stroke immediately. */
  const fromScroll = (): number => TEASER + (1 - TEASER) * scrolled()

  const step = (now: number): void => {
    if (!start) start = now
    const t = clamp01((now - start - DRAW_DELAY_MS) / DRAW_MS)
    const teaser = easeOut(t) * TEASER
    paint(Math.max(teaser, fromScroll()))

    if (t < 1) {
      frame = requestAnimationFrame(step)
    } else {
      frame = 0
      teaserDone = true
    }
  }

  /**
   * Take the mark down to nothing and start writing. Deferred until the page is actually visible:
   * rAF does not fire in a hidden tab, so starting blind would leave the hero empty until focus.
   */
  const begin = (): void => {
    if (running) return
    running = true
    paint(0)
    frame = requestAnimationFrame(step)
  }

  const onScroll = (): void => {
    if (!running) return
    // Once the load teaser has finished, scroll owns the value outright — no rAF loop needed.
    if (teaserDone) paint(fromScroll())
    else if (!frame) frame = requestAnimationFrame(step)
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

/** Top bar appears once the hero has been left behind. */
function initTopbar(): void {
  const bar = document.querySelector<HTMLElement>('[data-topbar]')
  const hero = document.querySelector<HTMLElement>('[data-hero]')
  if (!bar || !hero) return

  const observer = new IntersectionObserver(
    ([entry]) => bar.classList.toggle('is-visible', !entry.isIntersecting),
    { rootMargin: '-72px 0px 0px 0px' },
  )
  observer.observe(hero)
}

/** Sections settle in once, then stop being watched. */
function initReveals(): void {
  if (REDUCED_MOTION || !('IntersectionObserver' in window)) return

  const targets = document.querySelectorAll<HTMLElement>('[data-reveal]')
  // Only now — with an observer available to bring them back — is it safe to hide anything.
  document.documentElement.classList.add('js-reveal')

  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue
        entry.target.classList.add('is-in')
        observer.unobserve(entry.target)
      }
    },
    { threshold: 0.15, rootMargin: '0px 0px -8% 0px' },
  )
  targets.forEach((el) => observer.observe(el))
}

/**
 * The rink: the bundled demo program's actual geometry, drawn on in program order.
 *
 * Traces carry `data-start` (their position in the music, 0–1) from the generator, so the drawing
 * order on the page is the order the skater performs them.
 */
function initRink(): void {
  const host = document.querySelector<HTMLElement>('[data-rink-host]')
  if (!host) return

  host.innerHTML = programTraceSvg

  const figure = document.querySelector<HTMLElement>('[data-rink]')
  const svg = host.querySelector('svg')
  if (!figure || !svg) return

  // Whole sequence spans ~4.2s; each trace is staggered by where it sits in the program.
  const SPAN_MS = 4200
  const stagger = (el: Element, extra = 0): void => {
    const start = Number(el.getAttribute('data-start') ?? '0')
    ;(el as SVGElement).style.setProperty('--delay', `${Math.round(start * SPAN_MS + extra)}ms`)
  }
  svg.querySelectorAll('.trace').forEach((el) => stagger(el))
  svg.querySelectorAll('.marker').forEach((el) => stagger(el, 420))

  // The traces start undrawn, so anything that stops the observer must fall back to "just show it".
  if (REDUCED_MOTION || !('IntersectionObserver' in window)) {
    figure.classList.add('is-drawing')
    return
  }

  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue
        figure.classList.add('is-drawing')
        observer.disconnect()
      }
    },
    { threshold: 0.25 },
  )
  observer.observe(figure)
}

initHero()
initTopbar()
initReveals()
initRink()
