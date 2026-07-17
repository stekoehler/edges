<script lang="ts">
  import { CROSS_INTERVAL_M } from '../../rink/sheet-geometry'
  import { RINK_LENGTH_M, RINK_WIDTH_M } from '../../rink/sheet-geometry'

  interface Props {
    scale?: number
    extentM?: number
  }

  let { scale = 14, extentM = 90 }: Props = $props()

  const size = $derived(extentM * 2 * scale)

  const crosses = $derived.by(() => {
    const pts: { x: number; y: number; origin?: boolean; onIce: boolean }[] = []
    const halfL = RINK_LENGTH_M / 2
    const halfW = RINK_WIDTH_M / 2
    for (let xm = -extentM; xm <= extentM; xm += CROSS_INTERVAL_M) {
      for (let ym = -extentM; ym <= extentM; ym += CROSS_INTERVAL_M) {
        pts.push({
          x: xm,
          y: ym,
          origin: xm === 0 && ym === 0,
          onIce: Math.abs(xm) <= halfL && Math.abs(ym) <= halfW,
        })
      }
    }
    return pts
  })

  function gx(m: number) {
    return size / 2 + m * scale
  }
  function gy(m: number) {
    return size / 2 - m * scale
  }
</script>

<svg
  class="grid"
  width={size}
  height={size}
  viewBox="0 0 {size} {size}"
  aria-hidden="true"
>
  {#each crosses as c}
    <g transform="translate({gx(c.x)},{gy(c.y)})" class:origin={c.origin} class:on-ice={c.onIce}>
      <line x1="-4" y1="0" x2="4" y2="0" class="cross" />
      <line x1="0" y1="-4" x2="0" y2="4" class="cross" />
    </g>
  {/each}
</svg>

<style>
  .grid {
    position: absolute;
    left: 50%;
    top: 50%;
    transform: translate(-50%, -50%);
    pointer-events: none;
    z-index: 0;
  }
  .cross {
    stroke: rgba(118, 159, 205, 0.26);
    stroke-width: 1;
  }
  .on-ice .cross {
    stroke: rgba(118, 159, 205, 0.38);
  }
  .origin .cross {
    stroke: var(--accent);
    stroke-width: 1.5;
  }
</style>
