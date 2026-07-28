<script lang="ts">
  import {
    RINK_BOARDS_VAR,
    RINK_CENTER_VAR,
    RINK_QUARTER_VAR,
    rinkPx,
    toSheetPx,
    verticalLineMarkingExtents,
  } from '../../rink/sheet-geometry'

  interface Props {
    scale?: number
    blueLineOffsetM: number
  }

  let { scale = 14, blueLineOffsetM }: Props = $props()

  const px = $derived(rinkPx(scale))
  const blueNegY = $derived(markingLineY(-blueLineOffsetM))
  const bluePosY = $derived(markingLineY(blueLineOffsetM))
  const centerY = $derived(markingLineY(0))

  function mx(m: number) {
    return toSheetPx(m, 0, scale).x
  }

  function markingLineY(xm: number) {
    const { ymin, ymax } = verticalLineMarkingExtents(xm)
    return {
      y1: toSheetPx(xm, ymax, scale).y,
      y2: toSheetPx(xm, ymin, scale).y,
    }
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
    x1={mx(-blueLineOffsetM)}
    y1={blueNegY.y1}
    x2={mx(-blueLineOffsetM)}
    y2={blueNegY.y2}
    stroke={RINK_QUARTER_VAR}
    stroke-width={px.line}
  />
  <line
    x1={mx(blueLineOffsetM)}
    y1={bluePosY.y1}
    x2={mx(blueLineOffsetM)}
    y2={bluePosY.y2}
    stroke={RINK_QUARTER_VAR}
    stroke-width={px.line}
  />
  <line
    x1={mx(0)}
    y1={centerY.y1}
    x2={mx(0)}
    y2={centerY.y2}
    stroke={RINK_CENTER_VAR}
    stroke-width={px.line}
  />
</svg>

<style>
  .sheet {
    display: block;
    position: relative;
    z-index: 1;
    filter: var(--rink-surface-filter, none);
  }
</style>
