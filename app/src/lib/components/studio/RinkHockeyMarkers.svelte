<script lang="ts">
  import type { RinkMarkingsResolved } from '../../rink/rinkMarkings'
  import { rinkMarkingClipRectFromPx } from '../../rink/rinkSheetInViewBox'
  import { rinkPx, toSheetPx, verticalLineMarkingExtents } from '../../rink/sheet-geometry'

  interface Props {
    markings: RinkMarkingsResolved
    scale?: number
  }

  let { markings, scale = 14 }: Props = $props()

  const px = $derived(rinkPx(scale))
  const line = $derived(px.line)
  const clipRect = $derived(rinkMarkingClipRectFromPx(px, scale))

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

  function circlePx(cx: number, cy: number, radiusM: number) {
    const center = toSheetPx(cx, cy, scale)
    const edge = toSheetPx(cx + radiusM, cy, scale)
    return {
      cx: center.x,
      cy: center.y,
      r: Math.abs(edge.x - center.x),
    }
  }
</script>

{#if markings.showHockeyOverlay && markings.goalLineOffsetM != null}
  <svg
    class="hockey-markers"
    width={px.w}
    height={px.h}
    viewBox="0 0 {px.w} {px.h}"
    aria-hidden="true"
  >
    <defs>
      <clipPath id="rink-hockey-clip-studio">
        <rect
          x={clipRect.x}
          y={clipRect.y}
          width={clipRect.width}
          height={clipRect.height}
          rx={clipRect.rx}
        />
      </clipPath>
    </defs>
    <g clip-path="url(#rink-hockey-clip-studio)">
      {#each [-markings.goalLineOffsetM, markings.goalLineOffsetM] as xm (xm)}
        {@const goal = markingLineY(xm)}
        <line
          x1={mx(xm)}
          y1={goal.y1}
          x2={mx(xm)}
          y2={goal.y2}
          stroke="var(--rink-goal)"
          stroke-width={line}
          opacity="0.85"
        />
      {/each}

      {#if markings.centerCircleRadiusM != null}
        {@const center = circlePx(0, 0, markings.centerCircleRadiusM)}
        {@const dot = circlePx(0, 0, markings.faceOffDotRadiusM)}
        <circle
          cx={center.cx}
          cy={center.cy}
          r={center.r}
          fill="none"
          stroke="var(--rink-faceoff)"
          stroke-width={line}
          opacity="0.5"
        />
        <circle cx={dot.cx} cy={dot.cy} r={dot.r} fill="var(--rink-faceoff)" />
      {/if}

      {#if markings.endZoneCircleRadiusM != null}
        {#each markings.endZoneCircleCenters as center (center.x + ',' + center.y)}
          {@const circle = circlePx(center.x, center.y, markings.endZoneCircleRadiusM!)}
          {@const dot = circlePx(center.x, center.y, markings.faceOffDotRadiusM)}
          <circle
            cx={circle.cx}
            cy={circle.cy}
            r={circle.r}
            fill="none"
            stroke="var(--rink-goal)"
            stroke-width={line}
            opacity="0.5"
          />
          <circle cx={dot.cx} cy={dot.cy} r={dot.r} fill="var(--rink-goal)" />
        {/each}
      {/if}
    </g>
  </svg>
{/if}

<style>
  .hockey-markers {
    display: block;
    position: absolute;
    inset: 0;
    z-index: 1;
    pointer-events: none;
  }
</style>
