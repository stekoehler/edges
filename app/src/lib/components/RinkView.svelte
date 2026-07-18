<script lang="ts">
  import { pathToSvgD, toSvg, eventColor, fromSvg } from '../rink/coords'
  import { annotationPosition } from '../studio/annotations'
  import { addPathPoint } from '../store'
  import type { ProgramDocument } from '../types'

  interface Props {
    doc: ProgramDocument
    width?: number
    height?: number
    playheadSec?: number
    selected?: string | null
    drawMode?: boolean
    onSelect?: (id: string) => void
  }

  let {
    doc,
    width = 600,
    height = 300,
    playheadSec = 0,
    selected = null,
    drawMode = false,
    onSelect,
  }: Props = $props()

  function handleClick(e: MouseEvent) {
    const host = e.currentTarget as HTMLElement
    const svg = host.querySelector('svg')
    if (!svg) return
    const pt = svg.createSVGPoint()
    pt.x = e.clientX
    pt.y = e.clientY
    const loc = pt.matrixTransform(svg.getScreenCTM()?.inverse())
    const rink = fromSvg(loc.x, loc.y, width, height)

    if (drawMode && selected) {
      addPathPoint(selected, { x: rink.x, y: rink.y })
      return
    }

    // hit-test nearest event exit
    let best: { id: string; d: number } | null = null
    for (const ev of doc.events) {
      const pos = ev.exit?.pos ?? ev.entry?.pos
      if (!pos) continue
      const { sx, sy } = toSvg(pos.x, pos.y, width, height)
      const d = (sx - loc.x) ** 2 + (sy - loc.y) ** 2
      if (!best || d < best.d) best = { id: ev.id, d }
    }
    if (best && best.d < 400 && onSelect) onSelect(best.id)
  }

  const eventsWithPaths = $derived(doc.events.filter((e) => e.path?.length || e.pathCurve?.segments?.length))
</script>

<div
  class="rink-hit"
  role="button"
  tabindex="0"
  onclick={handleClick}
  onkeydown={(e) => e.key === 'Enter' && handleClick(e as unknown as MouseEvent)}
>
<!-- svelte-ignore a11y_click_events_have_key_events -->
<svg
  class="rink"
  viewBox="0 0 {width} {height}"
  role="img"
  aria-label="Rink map"
>
  <rect x="0" y="0" width={width} height={height} fill="var(--ice)" />
  <rect
    x={(width - (width * 0.92)) / 2}
    y={(height - (height * 0.88)) / 2}
    width={width * 0.92}
    height={height * 0.88}
    fill="none"
    stroke="var(--frost)"
    stroke-width="1"
  />
  {#each eventsWithPaths as ev (ev.id)}
    {@const d = pathToSvgD(ev, width, height)}
    {#if d}
      <path
        d={d}
        fill="none"
        stroke={selected === ev.id ? 'var(--accent)' : 'var(--blade)'}
        stroke-width={selected === ev.id ? 2.2 : 1.4}
        opacity="0.85"
      />
    {/if}
  {/each}
  {#each doc.events as ev (ev.id)}
    {@const pos = ev.exit?.pos ?? ev.entry?.pos}
    {#if pos}
      {@const { sx, sy } = toSvg(pos.x, pos.y, width, height)}
      {@const isEl = ev.kind === 'element' && ev.element}
      <circle
        cx={sx}
        cy={sy}
        r={selected === ev.id ? 7 : 5}
        fill={isEl ? eventColor(ev.kind, true) : eventColor(ev.kind, false)}
        stroke={selected === ev.id ? 'var(--ink)' : 'none'}
        stroke-width="1.5"
      />
      {#if isEl && ev.element}
        <text x={sx + 8} y={sy + 4} font-size="10" fill="var(--blade)" class="mono">{ev.element.code}</text>
      {/if}
    {/if}
  {/each}
  {#each doc.annotations ?? [] as ann (ann.id)}
    {@const pos = annotationPosition(ann, doc.events)}
    {#if pos}
      {@const { sx, sy } = toSvg(pos.x, pos.y, width, height)}
      <circle cx={sx} cy={sy} r="4" fill="var(--ember)" opacity="0.9" />
    {/if}
  {/each}
</svg>
</div>

<style>
  .rink-hit {
    width: 100%;
    height: 100%;
    cursor: crosshair;
  }
  .rink {
    width: 100%;
    height: 100%;
    display: block;
    border: 1px solid var(--frost);
    background: linear-gradient(var(--frost) 0.5px, transparent 0.5px) 0 0 / 100% 28px,
      linear-gradient(90deg, var(--frost) 0.5px, transparent 0.5px) 0 0 / 28px 100%;
    background-color: var(--ice);
  }
</style>
