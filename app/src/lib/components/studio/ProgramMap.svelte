<script lang="ts">
  import { fillForProgress, strokeForProgress } from '../../studio/colors'
  import { fromSvg, pathToSvgD, toSvg } from '../../rink/coords'
  import { addPathPoint } from '../../store'
  import type { ProgramDocument } from '../../types'

  interface Props {
    doc: ProgramDocument
    scale?: number
    selected?: string | null
    drawMode?: boolean
    onSelect?: (id: string) => void
  }

  let { doc, scale = 14, selected = null, drawMode = false, onSelect }: Props = $props()

  const width = $derived(60 * scale)
  const height = $derived(30 * scale)

  const elementOrder = $derived.by(() => {
    const els = doc.events
      .filter((e) => e.kind === 'element' && e.element)
      .sort((a, b) => a.time.startSec - b.time.startSec)
    const map = new Map<string, number>()
    els.forEach((e, i) => map.set(e.id, i))
    return { map, total: els.length }
  })

  function handleClick(e: MouseEvent) {
    const svg = e.currentTarget as SVGSVGElement
    const pt = svg.createSVGPoint()
    pt.x = e.clientX
    pt.y = e.clientY
    const loc = pt.matrixTransform(svg.getScreenCTM()?.inverse())
    const rink = fromSvg(loc.x, loc.y, width, height)

    if (drawMode && selected) {
      addPathPoint(selected, rink)
      return
    }

    let best: { id: string; d: number } | null = null
    for (const ev of doc.events) {
      const pos = ev.exit?.pos ?? ev.entry?.pos
      if (!pos) continue
      const { sx, sy } = toSvg(pos.x, pos.y, width, height)
      const d = (sx - loc.x) ** 2 + (sy - loc.y) ** 2
      if (!best || d < best.d) best = { id: ev.id, d }
    }
    if (best && best.d < 400) onSelect?.(best.id)
  }

  const paths = $derived(
    doc.events
      .filter((e) => e.path?.length || e.pathCurve?.segments?.length)
      .sort((a, b) => a.time.startSec - b.time.startSec),
  )

  function progIndex(eventId: string) {
    return elementOrder.map.get(eventId) ?? 0
  }
</script>

<!-- svelte-ignore a11y_click_events_have_key_events -->
<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
<svg
  class="map"
  width={width}
  height={height}
  viewBox="0 0 {width} {height}"
  role="img"
  aria-label="Program map"
  onclick={handleClick}
>
  {#each paths as ev, i (ev.id)}
    {@const d = pathToSvgD(ev, width, height)}
    {@const idx = elementOrder.map.has(ev.id) ? progIndex(ev.id) : i}
    {#if d}
      <path
        {d}
        fill="none"
        stroke={strokeForProgress(idx, Math.max(elementOrder.total, paths.length))}
        stroke-width={selected === ev.id ? 2.4 : 1.6}
        stroke-linecap="round"
        opacity="0.88"
      />
    {/if}
  {/each}

  {#each doc.events as ev (ev.id)}
    {@const pos = ev.exit?.pos ?? ev.entry?.pos}
    {#if pos}
      {@const { sx, sy } = toSvg(pos.x, pos.y, width, height)}
      {@const isEl = ev.kind === 'element' && ev.element}
      {@const idx = progIndex(ev.id)}
      {@const fill = fillForProgress(idx, elementOrder.total)}
      {#if isEl && ev.element?.type?.includes('jump')}
        <polygon
          points="{sx},{sy - 7} {sx + 6},{sy + 5} {sx - 6},{sy + 5}"
          {fill}
          stroke={selected === ev.id ? 'var(--ink)' : 'var(--accent)'}
          stroke-width={selected === ev.id ? 1.8 : 1}
        />
        <text
          x={sx + 9}
          y={sy + 4}
          font-size="10"
          font-weight="500"
          fill="var(--blade)"
          font-family="Nunito Sans, system-ui, sans-serif"
        >{ev.element?.code}</text>
      {:else if isEl && ev.element?.type === 'spin'}
        <g transform="translate({sx},{sy})">
          <path
            d="M -5 3 A 5 5 0 1 1 4 -4"
            fill="none"
            stroke={fill}
            stroke-width="2"
          />
          <path d="M 4 -4 L 1 -7 L 3 -3 Z" fill={fill} stroke="none" />
        </g>
        <text
          x={sx + 9}
          y={sy + 4}
          font-size="10"
          font-weight="500"
          fill="var(--blade)"
          font-family="Nunito Sans, system-ui, sans-serif"
        >{ev.element?.code}</text>
      {:else if isEl}
        <circle
          cx={sx}
          cy={sy}
          r="5"
          {fill}
          stroke={selected === ev.id ? 'var(--ink)' : 'none'}
          stroke-width="1.5"
        />
        <text
          x={sx + 9}
          y={sy + 4}
          font-size="10"
          font-weight="500"
          fill="var(--blade)"
          font-family="Nunito Sans, system-ui, sans-serif"
        >{ev.element?.code}</text>
      {:else if ev.kind === 'theatrical'}
        <circle cx={sx} cy={sy} r="6" fill="none" stroke="var(--accent-forest)" stroke-width="1.5" />
      {/if}
    {/if}
  {/each}

  {#each doc.annotations ?? [] as ann (ann.id)}
    {#if ann.pos}
      {@const { sx, sy } = toSvg(ann.pos.x, ann.pos.y, width, height)}
      <circle cx={sx} cy={sy} r="3.5" fill="var(--accent-coral)" />
    {/if}
  {/each}
</svg>

<style>
  .map {
    position: absolute;
    left: 0;
    top: 0;
    cursor: crosshair;
    z-index: 2;
  }
</style>
