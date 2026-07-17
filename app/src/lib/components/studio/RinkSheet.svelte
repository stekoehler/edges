<script lang="ts">
  import {
    BLUE_LINE_OFFSET_M,
    CROSS_INTERVAL_M,
    RINK_BOARDS_VAR,
    RINK_CENTER_VAR,
    RINK_QUARTER_VAR,
    rinkPx,
    toSheetPx,
  } from '../../rink/sheet-geometry'

  interface Props {
    scale?: number
  }

  let { scale = 14 }: Props = $props()

  const px = $derived(rinkPx(scale))
  const interval = CROSS_INTERVAL_M

  const crosses = $derived.by(() => {
    const pts: { x: number; y: number; origin?: boolean }[] = []
    const halfL = 60 / 2
    const halfW = 30 / 2
    for (let xm = -halfL; xm <= halfL; xm += interval) {
      for (let ym = -halfW; ym <= halfW; ym += interval) {
        pts.push({ x: xm, y: ym, origin: xm === 0 && ym === 0 })
      }
    }
    return pts
  })

  function mx(m: number) {
    return toSheetPx(m, 0, scale).x
  }
</script>

<svg
  class="sheet"
  width={px.w}
  height={px.h}
  viewBox="0 0 {px.w} {px.h}"
  role="img"
  aria-label="ISU figure skating rink 60 by 30 meters"
>
  <rect x="0" y="0" width={px.w} height={px.h} rx={px.corner} fill="var(--ice-surface)" />
  <rect
    x={px.line / 2}
    y={px.line / 2}
    width={px.w - px.line}
    height={px.h - px.line}
    rx={Math.max(0, px.corner - px.line / 2)}
    fill="none"
    stroke={RINK_BOARDS_VAR}
    stroke-width={px.line}
  />
  <line
    x1={mx(-BLUE_LINE_OFFSET_M)}
    y1="0"
    x2={mx(-BLUE_LINE_OFFSET_M)}
    y2={px.h}
    stroke={RINK_QUARTER_VAR}
    stroke-width={px.line}
  />
  <line
    x1={mx(BLUE_LINE_OFFSET_M)}
    y1="0"
    x2={mx(BLUE_LINE_OFFSET_M)}
    y2={px.h}
    stroke={RINK_QUARTER_VAR}
    stroke-width={px.line}
  />
  <line x1={mx(0)} y1="0" x2={mx(0)} y2={px.h} stroke={RINK_CENTER_VAR} stroke-width={px.line} />

  {#each crosses as c}
    {@const p = toSheetPx(c.x, c.y, scale)}
    <g transform="translate({p.x},{p.y})" class:origin={c.origin}>
      <line x1="-4" y1="0" x2="4" y2="0" class="cross" />
      <line x1="0" y1="-4" x2="0" y2="4" class="cross" />
    </g>
  {/each}
</svg>

<style>
  .sheet {
    display: block;
    position: relative;
    z-index: 1;
    filter: drop-shadow(0 12px 40px rgba(46, 74, 99, 0.1))
      drop-shadow(0 2px 8px rgba(46, 74, 99, 0.05));
  }
  .cross {
    stroke: rgba(118, 159, 205, 0.48);
    stroke-width: 1;
  }
  .origin .cross {
    stroke: var(--accent);
    stroke-width: 1.5;
  }
</style>
