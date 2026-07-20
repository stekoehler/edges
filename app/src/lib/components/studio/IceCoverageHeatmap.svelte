<script lang="ts">
  import { rinkPx } from '../../rink/sheet-geometry'
  import type { IceCoverageHeatmap } from '../../studio/iceCoverage'

  interface Props {
    heatmap: IceCoverageHeatmap
    scale: number
    showZoneGrid?: boolean
  }

  let { heatmap, scale, showZoneGrid = true }: Props = $props()

  const px = $derived(rinkPx(scale))
  const cellW = $derived(px.w / heatmap.cols)
  const cellH = $derived(px.h / heatmap.rows)

  const zoneLinesX = $derived([-15, 0, 15].map((m) => px.w / 2 + m * scale))
  const zoneLineY = $derived(px.h / 2)

  const cells = $derived.by(() => {
    const out: { row: number; col: number; v: number }[] = []
    for (let row = 0; row < heatmap.rows; row++) {
      for (let col = 0; col < heatmap.cols; col++) {
        const v = heatmap.normalized[row * heatmap.cols + col]
        if (v > 0) out.push({ row, col, v })
      }
    }
    return out
  })
</script>

<svg
  class="heatmap"
  width={px.w}
  height={px.h}
  viewBox="0 0 {px.w} {px.h}"
  aria-hidden="true"
>
  {#each cells as cell (`${cell.row}-${cell.col}`)}
    {@const svgRow = heatmap.rows - 1 - cell.row}
    <rect
      x={cell.col * cellW}
      y={svgRow * cellH}
      width={cellW + 0.2}
      height={cellH + 0.2}
      fill="var(--accent-teal)"
      opacity={0.08 + cell.v * 0.42}
    />
  {/each}

  {#if showZoneGrid}
    {#each zoneLinesX as x}
      <line x1={x} y1="0" x2={x} y2={px.h} class="zone-line" />
    {/each}
    <line x1="0" y1={zoneLineY} x2={px.w} y2={zoneLineY} class="zone-line" />
  {/if}
</svg>

<style>
  .heatmap {
    position: absolute;
    left: 0;
    top: 0;
    pointer-events: none;
    z-index: 1;
  }
  .zone-line {
    stroke: var(--border-teal-subtle);
    stroke-width: 1;
    stroke-dasharray: 4 6;
  }
</style>
