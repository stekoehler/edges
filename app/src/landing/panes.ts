/**
 * The desk's working panes: element list and score, waveform and lanes, builder strip. Rendered
 * from the program's own data. At rest they show the finished program, which is what the stacked
 * page and reduced motion get; the reel drives them second by second.
 */

import { cueStop, technicalScoreAt, type Performance, type Pose, type ScoredElement, type StopKind } from './skate'

export interface Panes {
  /** `finish` is how far the component score has been added, 0–1. */
  show(sec: number, finish: number, pose: Pose): void
}

const TAB_OF: Record<StopKind, string> = {
  jump: 'jumps',
  spin: 'spins',
  step: 'steps',
  choreo: 'expression',
  theatrical: 'expression',
  pose: 'expression',
}

function el(tag: string, className: string, text = ''): HTMLElement {
  const node = document.createElement(tag)
  node.className = className
  if (text) node.textContent = text
  return node
}

const clock = (sec: number): string => `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, '0')}`

export function createPanes(perf: Performance): Panes | null {
  const find = (name: string): HTMLElement | null => document.querySelector(`[data-live="${name}"]`)
  const list = find('elements')
  const counts = find('counts')
  const tes = find('tes')
  const pcs = find('pcs')
  const tss = find('tss')
  const lanes = find('lanes')
  const time = find('clock')
  const cue = find('cue')
  const cueCode = find('cue-code')
  const cueName = find('cue-name')
  if (!list || !counts || !tes || !pcs || !tss || !lanes || !time || !cue || !cueCode || !cueName) return null

  const rows = perf.elements.map((element, i) => {
    const row = el('li', 'score-row')
    row.append(
      el('span', 'score-n', String(i + 1)),
      el('span', 'score-code', element.code),
      el('span', 'score-value', element.value.toFixed(2) + (element.secondHalf ? ' x' : '')),
    )
    list.append(row)
    return row
  })

  const kinds: [ScoredElement['kind'], string][] = [
    ['jump', 'Jumps'],
    ['spin', 'Spins'],
    ['choreo', 'ChSq'],
  ]
  const counters = kinds.map(([kind, label]) => {
    const value = el('b', '')
    const item = el('span', 'count', `${label} `)
    item.append(value)
    counts.append(item)
    return { kind, item, value }
  })

  // ── Timeline ──
  const percent = (sec: number): string => `${((100 * sec) / perf.duration).toFixed(3)}%`
  const n = perf.peaks.length
  const bars = perf.peaks.map((peak, i) => `M${i + 0.5} ${50 - peak * 0.46}V${50 + peak * 0.46}`).join('')
  const wave = (className: string): string =>
    `<svg class="${className}" viewBox="0 0 ${n} 100" preserveAspectRatio="none" aria-hidden="true"><path d="${bars}"/></svg>`
  const music = el('div', 'lane lane-music')
  music.innerHTML = wave('wave') + wave('wave wave-played')
  const clip = (className: string, start: number, end: number, label = ''): HTMLElement => {
    const node = el('span', `clip ${className}`, label)
    node.style.left = percent(start)
    node.style.width = percent(end - start)
    return node
  }
  const chapters = el('div', 'lane lane-chapters')
  chapters.append(...perf.chapters.map((c) => clip('clip-chapter', c.start, c.end, c.label)))
  const elements = el('div', 'lane lane-elements')
  const elementClips = perf.elements.map((e) => clip('clip-element', e.start, e.end))
  elements.append(...elementClips)
  const movement = el('div', 'lane lane-movement')
  movement.append(
    ...perf.stops
      .filter((s) => s.kind !== 'jump' && s.kind !== 'spin')
      .map((s) => clip(`clip-move clip-${s.kind}`, s.start, s.end)),
  )
  lanes.append(chapters, music, elements, movement, el('div', 'playhead'))

  const tabs = [...cue.querySelectorAll<HTMLElement>('[data-tab]')]
  const takeoffs = [...cue.querySelectorAll<HTMLElement>('[data-takeoff]')]

  const write = (node: HTMLElement, text: string): void => {
    if (node.textContent !== text) node.textContent = text
  }

  return {
    show(sec, finish, pose) {
      perf.elements.forEach((element, i) => {
        const done = sec >= element.end
        const now = !done && sec >= element.start
        rows[i].classList.toggle('is-done', done)
        rows[i].classList.toggle('is-now', now)
        elementClips[i].classList.toggle('is-done', done || now)
      })
      for (const { kind, item, value } of counters) {
        const done = perf.elements.filter((e) => e.kind === kind && sec >= e.end).length
        write(value, `${done}/${perf.limits[kind]}`)
        item.classList.toggle('is-full', done === perf.limits[kind])
      }
      const technical = finish >= 1 ? perf.tes : technicalScoreAt(perf, sec)
      const components = finish >= 1 ? perf.pcs : perf.pcs * finish
      write(tes, technical.toFixed(2))
      write(pcs, components.toFixed(2))
      write(tss, (finish >= 1 ? perf.tss : technical + components).toFixed(2))
      write(time, `${clock(sec)} / ${clock(perf.duration)}`)
      lanes.style.setProperty('--play', percent(sec))

      const { stop, upcoming } = cueStop(perf, pose)
      cue.classList.toggle('is-upcoming', upcoming)
      write(cueCode, stop.code ?? stop.name)
      write(cueName, stop.code ? stop.name : '')
      for (const tab of tabs) tab.classList.toggle('is-on', tab.dataset.tab === TAB_OF[stop.kind])
      const letters = stop.kind === 'jump' ? (stop.code ?? '').split('+').map((leg) => leg.replace(/^\d/, '')) : []
      for (const key of takeoffs) key.classList.toggle('is-on', letters.includes(key.dataset.takeoff ?? ''))
    },
  }
}
