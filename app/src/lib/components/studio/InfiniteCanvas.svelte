<script lang="ts">
  import type { Snippet } from 'svelte'
  import { setContext } from 'svelte'
  import type { CanvasNav } from '../../studio/canvasNav'
  import { canvasZoom, canvasView, clampZoom, rinkCenterPan, rinkCenterPanForCell, RINK_PX_PER_M } from '../../studio/canvasView'

  interface Props {
    children: Snippet
    overlay?: Snippet
    /** When true, center rink using cell dimensions (docked canvas column). */
    centerInCell?: boolean
  }

  let { children, overlay, centerInCell = false }: Props = $props()

  let panX = $state(0)
  let panY = $state(0)
  let zoom = $state(1)
  let panning = $state(false)
  let panOx = 0
  let panOy = 0
  let spaceHeld = $state(false)

  let containerEl: HTMLDivElement | undefined = $state()
  let centeredOnLoad = false

  function syncViewSize() {
    if (!containerEl) return
    canvasView.update((v) => ({
      ...v,
      w: containerEl!.clientWidth,
      h: containerEl!.clientHeight,
    }))
  }

  function syncPan() {
    canvasView.update((v) => ({ ...v, panX, panY }))
  }

  canvasZoom.set(1)

  function beginPan(e: { clientX: number; clientY: number }) {
    panning = true
    panOx = e.clientX - panX
    panOy = e.clientY - panY
  }

  setContext<CanvasNav>('canvasNav', {
    beginPan,
    spacePan: () => spaceHeld,
  })

  function isTypingTarget(target: EventTarget | null) {
    const tag = (target as HTMLElement | null)?.tagName
    return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT'
  }

  function onWindowKeyDown(e: KeyboardEvent) {
    if (e.code === 'Space' && !isTypingTarget(e.target)) {
      spaceHeld = true
    }
  }

  function onWindowKeyUp(e: KeyboardEvent) {
    if (e.code === 'Space') spaceHeld = false
  }

  function canPanFromBackground(e: MouseEvent) {
    const onRink = !!(e.target as HTMLElement).closest('.sheet-anchor')
    if (e.button === 1) return true
    if (e.button === 0 && spaceHeld) return true
    if (e.button === 0 && !onRink) return true
    return false
  }

  function onBgDown(e: MouseEvent) {
    if (!canPanFromBackground(e)) return
    beginPan(e)
  }

  function onMove(e: MouseEvent) {
    if (!panning) return
    panX = e.clientX - panOx
    panY = e.clientY - panOy
    syncPan()
  }

  function onUp() {
    panning = false
  }

  function wheelDelta(e: WheelEvent): number {
    let dy = e.deltaY
    if (e.deltaMode === WheelEvent.DOM_DELTA_LINE) dy *= 16
    else if (e.deltaMode === WheelEvent.DOM_DELTA_PAGE) dy *= window.innerHeight * 0.85
    return dy
  }

  function onWheel(e: WheelEvent) {
    e.preventDefault()
    if (!containerEl) return
    const rect = containerEl.getBoundingClientRect()
    const mx = e.clientX - rect.left
    const my = e.clientY - rect.top
    const originX = rect.width * 0.5
    const originY = rect.height * 0.5
    const factor = Math.exp(-wheelDelta(e) * 0.001)
    const newZoom = clampZoom(zoom * factor)
    const scale0 = RINK_PX_PER_M * zoom
    const scale1 = RINK_PX_PER_M * newZoom
    const ratio = scale1 / scale0
    panX = panX + (mx - originX - panX) * (1 - ratio)
    panY = panY + (my - originY - panY) * (1 - ratio)
    zoom = newZoom
    canvasZoom.set(newZoom)
    syncPan()
  }

  $effect(() => {
    if (!containerEl) return
    syncViewSize()
    if (!centeredOnLoad) {
      const cw = containerEl.clientWidth
      const ch = containerEl.clientHeight
      const centered = centerInCell
        ? rinkCenterPanForCell(RINK_PX_PER_M * zoom, cw, ch)
        : rinkCenterPan(RINK_PX_PER_M * zoom, ch)
      panX = centered.panX
      panY = centered.panY
      syncPan()
      centeredOnLoad = true
    }
    const ro = new ResizeObserver(syncViewSize)
    ro.observe(containerEl)
    return () => ro.disconnect()
  })
</script>

<svelte:window
  onmousemove={onMove}
  onmouseup={onUp}
  onkeydown={onWindowKeyDown}
  onkeyup={onWindowKeyUp}
/>

<!-- svelte-ignore a11y_no_static_element_interactions -->
<div
  class="canvas"
  data-surface="rinkField"
  class:panning
  class:space-pan={spaceHeld}
  bind:this={containerEl}
  onmousedown={onBgDown}
  onwheel={onWheel}
>
  <div class="world" style="transform: translate3d({panX}px, {panY}px, 0)">
    <div class="sheet-anchor">
      {@render children()}
    </div>
    {#if overlay}
      <div class="overlay-layer">
        {@render overlay()}
      </div>
    {/if}
  </div>
</div>

<style>
  .canvas {
    position: absolute;
    inset: 0;
    overflow: hidden;
    background: var(--canvas-void);
    background-image:
      radial-gradient(ellipse 120% 80% at 50% 0%, var(--surface-ice-spotlight) 0%, transparent 55%),
      radial-gradient(circle at 1px 1px, var(--surface-accent-muted) 1px, transparent 0);
    background-size: 100% 100%, 28px 28px;
    cursor: grab;
  }
  .canvas.space-pan {
    cursor: grab;
  }
  .canvas.panning {
    cursor: grabbing;
  }
  .world {
    position: absolute;
    left: 50%;
    top: 50%;
    transform-origin: 0 0;
  }
  .sheet-anchor {
    position: relative;
  }
  .sheet-anchor :global(svg.sheet),
  .sheet-anchor :global(svg.map),
  .sheet-anchor :global(svg.grid) {
    shape-rendering: geometricPrecision;
    text-rendering: geometricPrecision;
  }
  .overlay-layer {
    position: absolute;
    left: 0;
    top: 0;
    width: 100%;
    height: 100%;
    pointer-events: none;
  }
  .overlay-layer :global(*) {
    pointer-events: auto;
  }
</style>
