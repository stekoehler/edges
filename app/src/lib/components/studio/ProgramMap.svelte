<script lang="ts">
  import { fillForProgress } from '../../studio/colors'
  import {
    decodePlacementPayload,
    inferEventFromPlacement,
    PLACEMENT_MIME,
  } from '../../studio/placement'
  import { fromSvg, pathToSvgD, toSvg } from '../../rink/coords'
  import {
    addPathPoint,
    commitPlacementGhost,
    movePlacementGhost,
    placementGhost,
    placeElementAt,
    rinkMenu,
  } from '../../store'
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

  let ghost = $state<{ payload: { code: string; mode: 'jump' | 'spin' | 'step' }; pos: { x: number; y: number } } | null>(null)
  let dragOver = $state(false)
  let ghostDragging = $state(false)
  let svgEl = $state<SVGSVGElement | undefined>(undefined)

  placementGhost.subscribe((v) => {
    ghost = v
  })

  const elementOrder = $derived.by(() => {
    const els = doc.events
      .filter((e) => e.kind === 'element' && e.element)
      .sort((a, b) => a.time.startSec - b.time.startSec)
    const map = new Map<string, number>()
    els.forEach((e, i) => map.set(e.id, i))
    return { map, total: els.length }
  })

  function clientToRink(e: { clientX: number; clientY: number }, svg: SVGSVGElement) {
    const pt = svg.createSVGPoint()
    pt.x = e.clientX
    pt.y = e.clientY
    const loc = pt.matrixTransform(svg.getScreenCTM()?.inverse())
    return fromSvg(loc.x, loc.y, width, height)
  }

  function handlePointerDown(e: PointerEvent) {
    const svg = e.currentTarget as SVGSVGElement
    if (ghost) {
      ghostDragging = true
      svg.setPointerCapture(e.pointerId)
      movePlacementGhost(clientToRink(e, svg))
      e.preventDefault()
      return
    }

    if (drawMode && selected) {
      addPathPoint(selected, clientToRink(e, svg))
    }
  }

  function handlePointerMove(e: PointerEvent) {
    if (!ghostDragging || !ghost || !svgEl) return
    movePlacementGhost(clientToRink(e, svgEl))
  }

  function handlePointerUp(e: PointerEvent) {
    if (!ghostDragging) return
    ghostDragging = false
    const svg = e.currentTarget as SVGSVGElement
    try {
      svg.releasePointerCapture(e.pointerId)
    } catch {
      /* ignore */
    }
    commitPlacementGhost()
  }

  function handleClick(e: MouseEvent) {
    if (ghost || ghostDragging) return
    const svg = e.currentTarget as SVGSVGElement

    let best: { id: string; d: number } | null = null
    for (const ev of doc.events) {
      const pos = ev.exit?.pos ?? ev.entry?.pos
      if (!pos) continue
      const { sx, sy } = toSvg(pos.x, pos.y, width, height)
      const pt = svg.createSVGPoint()
      pt.x = e.clientX
      pt.y = e.clientY
      const loc = pt.matrixTransform(svg.getScreenCTM()?.inverse())
      const d = (sx - loc.x) ** 2 + (sy - loc.y) ** 2
      if (!best || d < best.d) best = { id: ev.id, d }
    }
    if (best && best.d < 400) onSelect?.(best.id)
  }

  function handleContextMenu(e: MouseEvent) {
    e.preventDefault()
    const svg = e.currentTarget as SVGSVGElement
    const rink = clientToRink(e, svg)
    rinkMenu.set({ clientX: e.clientX, clientY: e.clientY, rinkPos: rink })
  }

  function onDragOver(e: DragEvent) {
    const types = e.dataTransfer?.types ?? []
    if (!types.includes(PLACEMENT_MIME)) return
    e.preventDefault()
    dragOver = true
    if (e.dataTransfer) e.dataTransfer.dropEffect = 'copy'
  }

  function onDragLeave() {
    dragOver = false
  }

  function onDrop(e: DragEvent) {
    e.preventDefault()
    dragOver = false
    const raw = e.dataTransfer?.getData(PLACEMENT_MIME)
    if (!raw) return
    const payload = decodePlacementPayload(raw)
    if (!payload) return
    const svg = e.currentTarget as SVGSVGElement
    placeElementAt(payload, clientToRink(e, svg))
  }

  const paths = $derived(
    doc.events
      .filter((e) => e.path?.length || e.pathCurve?.segments?.length)
      .sort((a, b) => a.time.startSec - b.time.startSec),
  )

  function progIndex(eventId: string) {
    return elementOrder.map.get(eventId) ?? 0
  }

  const ghostInferred = $derived(ghost ? inferEventFromPlacement(ghost.payload.code, ghost.payload.mode) : null)
</script>

<!-- svelte-ignore a11y_click_events_have_key_events -->
<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
<svg
  bind:this={svgEl}
  class="map"
  class:ghost-active={!!ghost}
  class:ghost-dragging={ghostDragging}
  class:drop-target={dragOver}
  width={width}
  height={height}
  viewBox="0 0 {width} {height}"
  role="img"
  aria-label="Program map"
  onclick={handleClick}
  onpointerdown={handlePointerDown}
  onpointermove={handlePointerMove}
  onpointerup={handlePointerUp}
  onpointercancel={handlePointerUp}
  oncontextmenu={handleContextMenu}
  ondragover={onDragOver}
  ondragleave={onDragLeave}
  ondrop={onDrop}
>
  {#each paths as ev, i (ev.id)}
    {@const d = pathToSvgD(ev, width, height)}
    {#if d}
      <path
        {d}
        fill="none"
        stroke={selected === ev.id ? 'var(--ink)' : 'var(--accent)'}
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
          <path d="M -5 3 A 5 5 0 1 1 4 -4" fill="none" stroke={fill} stroke-width="2" />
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

  {#if ghost && ghostInferred}
    {@const { sx, sy } = toSvg(ghost.pos.x, ghost.pos.y, width, height)}
    <g class="placement-ghost" pointer-events="none">
      <circle cx={sx} cy={sy} r="16" class="ghost-ring" />
      {#if ghostInferred.element?.type?.includes('jump')}
        <polygon
          points="{sx},{sy - 9} {sx + 8},{sy + 6} {sx - 8},{sy + 6}"
          fill="rgba(118, 159, 205, 0.55)"
          stroke="var(--accent)"
          stroke-width="2.2"
        />
      {:else if ghostInferred.element?.type === 'spin'}
        <g transform="translate({sx},{sy})">
          <path d="M -6 4 A 6 6 0 1 1 5 -5" fill="none" stroke="var(--accent)" stroke-width="2.4" />
        </g>
      {:else}
        <circle cx={sx} cy={sy} r="7" fill="rgba(118, 159, 205, 0.55)" stroke="var(--accent)" stroke-width="2.2" />
      {/if}
      <text
        x={sx + 12}
        y={sy + 4}
        font-size="11"
        font-weight="600"
        fill="var(--ink)"
        font-family="Nunito Sans, system-ui, sans-serif"
      >{ghost.payload.code}</text>
    </g>
  {/if}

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
    cursor: default;
    z-index: 2;
    touch-action: none;
  }
  .map.ghost-active {
    cursor: grab;
  }
  .map.ghost-dragging {
    cursor: grabbing;
  }
  .map.drop-target {
    outline: 2px dashed rgba(118, 159, 205, 0.65);
    outline-offset: -2px;
  }
  .ghost-ring {
    fill: rgba(118, 159, 205, 0.12);
    stroke: var(--accent);
    stroke-width: 1.5;
    stroke-dasharray: 4 3;
    animation: pulse 1.2s ease-in-out infinite;
  }
  @keyframes pulse {
    0%,
    100% {
      opacity: 0.55;
    }
    50% {
      opacity: 1;
    }
  }
</style>
