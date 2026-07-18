<script lang="ts">
  import { fade } from 'svelte/transition'
  import { RINK_LENGTH_M, RINK_WIDTH_M } from '../../rink/sheet-geometry'
  import {
    canvasRinkScale,
    canvasView,
    canvasZoom,
    crossGridOpacity,
    crossIntervalM,
    crossOriginOpacity,
    visibleMeterBounds,
    type CanvasViewState,
  } from '../../studio/canvasView'

  let view = $state<CanvasViewState>({ w: 800, h: 600, panX: 0, panY: 0 })
  let rinkScale = $state(14)
  let zoom = $state(1)

  canvasView.subscribe((v) => {
    view = v
  })
  canvasRinkScale.subscribe((s) => {
    rinkScale = s
  })
  canvasZoom.subscribe((z) => {
    zoom = z
  })

  const crossOpacity = $derived(crossGridOpacity(zoom, 'off-ice'))
  const originOpacity = $derived(crossOriginOpacity(zoom))
  const intervalM = $derived(crossIntervalM(rinkScale))
  const bounds = $derived(visibleMeterBounds({ ...view, rinkScale }, intervalM * 2))

  const layout = $derived.by(() => {
    const { xMin, xMax, yMin, yMax } = bounds
    const spanX = Math.max(xMax - xMin, 1)
    const spanY = Math.max(yMax - yMin, 1)
    const w = spanX * rinkScale
    const h = spanY * rinkScale
    const left = (xMin + RINK_LENGTH_M / 2) * rinkScale
    const top = (RINK_WIDTH_M / 2 - yMax) * rinkScale
    return { xMin, xMax, yMin, yMax, w, h, left, top }
  })

  const crosses = $derived.by(() => {
    const { xMin, xMax, yMin, yMax } = layout
    const step = intervalM
    const x0 = Math.floor(xMin / step) * step
    const x1 = Math.ceil(xMax / step) * step
    const y0 = Math.floor(yMin / step) * step
    const y1 = Math.ceil(yMax / step) * step
    const halfL = RINK_LENGTH_M / 2
    const halfW = RINK_WIDTH_M / 2
    const pts: { x: number; y: number; origin?: boolean }[] = []
    for (let xm = x0; xm <= x1 + step * 0.01; xm += step) {
      for (let ym = y0; ym <= y1 + step * 0.01; ym += step) {
        const rx = Math.round(xm * 1000) / 1000
        const ry = Math.round(ym * 1000) / 1000
        if (Math.abs(rx) <= halfL && Math.abs(ry) <= halfW) continue
        pts.push({ x: rx, y: ry, origin: rx === 0 && ry === 0 })
      }
    }
    return pts
  })

  function gx(m: number) {
    return (m - layout.xMin) * rinkScale
  }
  function gy(m: number) {
    return (layout.yMax - m) * rinkScale
  }
</script>

<svg
  class="grid"
  style="left:{layout.left}px;top:{layout.top}px;width:{layout.w}px;height:{layout.h}px;--cross-opacity:{crossOpacity};--origin-opacity:{originOpacity}"
  viewBox="0 0 {layout.w} {layout.h}"
  aria-hidden="true"
>
  {#key intervalM}
    <g in:fade={{ duration: 130 }} out:fade={{ duration: 90 }}>
      {#each crosses as c (c.x + ',' + c.y)}
        <g transform="translate({gx(c.x)},{gy(c.y)})" class:origin={c.origin}>
          <line x1="-4" y1="0" x2="4" y2="0" class="cross" />
          <line x1="0" y1="-4" x2="0" y2="4" class="cross" />
        </g>
      {/each}
    </g>
  {/key}
</svg>

<style>
  .grid {
    position: absolute;
    pointer-events: none;
    z-index: 0;
  }
  .cross {
    stroke: rgba(118, 159, 205, var(--cross-opacity, 0.22));
    stroke-width: 1;
  }
  .origin .cross {
    stroke: rgba(46, 120, 180, var(--origin-opacity, 0.75));
    stroke-width: 1.5;
  }
</style>
