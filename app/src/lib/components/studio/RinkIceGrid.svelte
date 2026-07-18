<script lang="ts">
  import { fade } from 'svelte/transition'
  import { RINK_LENGTH_M, RINK_WIDTH_M } from '../../rink/sheet-geometry'
  import {
    canvasRinkScale,
    canvasZoom,
    crossGridOpacity,
    crossIntervalM,
    crossOriginOpacity,
  } from '../../studio/canvasView'
  import { rinkPx, toSheetPx } from '../../rink/sheet-geometry'

  let rinkScale = $state(14)
  let zoom = $state(1)

  canvasRinkScale.subscribe((s) => {
    rinkScale = s
  })
  canvasZoom.subscribe((z) => {
    zoom = z
  })

  const crossOpacity = $derived(crossGridOpacity(zoom, 'on-ice'))
  const originOpacity = $derived(crossOriginOpacity(zoom))
  const px = $derived(rinkPx(rinkScale))
  const intervalM = $derived(crossIntervalM(rinkScale))

  const crosses = $derived.by(() => {
    const pts: { x: number; y: number; origin?: boolean }[] = []
    const halfL = RINK_LENGTH_M / 2
    const halfW = RINK_WIDTH_M / 2
    const step = intervalM
    const x0 = Math.floor(-halfL / step) * step
    const x1 = Math.ceil(halfL / step) * step
    const y0 = Math.floor(-halfW / step) * step
    const y1 = Math.ceil(halfW / step) * step
    for (let xm = x0; xm <= x1 + step * 0.01; xm += step) {
      for (let ym = y0; ym <= y1 + step * 0.01; ym += step) {
        const rx = Math.round(xm * 1000) / 1000
        const ry = Math.round(ym * 1000) / 1000
        if (Math.abs(rx) > halfL || Math.abs(ry) > halfW) continue
        pts.push({ x: rx, y: ry, origin: rx === 0 && ry === 0 })
      }
    }
    return pts
  })
</script>

<svg
  class="ice-grid"
  width={px.w}
  height={px.h}
  viewBox="0 0 {px.w} {px.h}"
  style="--cross-opacity:{crossOpacity};--origin-opacity:{originOpacity}"
  aria-hidden="true"
>
  {#key intervalM}
    <g in:fade={{ duration: 130 }} out:fade={{ duration: 90 }}>
      {#each crosses as c (c.x + ',' + c.y)}
        {@const p = toSheetPx(c.x, c.y, rinkScale)}
        <g transform="translate({p.x},{p.y})" class:origin={c.origin}>
          <line x1="-4" y1="0" x2="4" y2="0" class="cross" />
          <line x1="0" y1="-4" x2="0" y2="4" class="cross" />
        </g>
      {/each}
    </g>
  {/key}
</svg>

<style>
  .ice-grid {
    position: absolute;
    left: 0;
    top: 0;
    pointer-events: none;
    z-index: 2;
  }
  .cross {
    stroke: rgba(118, 159, 205, var(--cross-opacity, 0.42));
    stroke-width: 1;
  }
  .origin .cross {
    stroke: rgba(46, 120, 180, var(--origin-opacity, 0.85));
    stroke-width: 1.5;
  }
</style>
