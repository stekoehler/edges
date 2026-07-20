<script lang="ts">
  interface Props {
    majorTicks: number[]
    subMajorTicks: number[]
    secondTicks: number[]
    secondLabeledTicks: number[]
    halfSecondTicks: number[]
    fineTicks: number[]
    secPx: (sec: number) => number
  }

  let {
    majorTicks,
    subMajorTicks,
    secondTicks,
    secondLabeledTicks,
    halfSecondTicks,
    fineTicks,
    secPx,
  }: Props = $props()
</script>

<div class="sec-grid" aria-hidden="true">
  {#each fineTicks as t (t)}
    <div class="line tier-fine" style="left:{secPx(t)}px"></div>
  {/each}
  {#each halfSecondTicks as t (t)}
    <div class="line tier-half" style="left:{secPx(t)}px"></div>
  {/each}
  {#each secondTicks as t (t)}
    <div class="line tier-second" style="left:{secPx(t)}px"></div>
  {/each}
  {#each secondLabeledTicks as t (t)}
    <div class="line tier-second" style="left:{secPx(t)}px"></div>
  {/each}
  {#each subMajorTicks as t (t)}
    <div class="line tier-sub" style="left:{secPx(t)}px"></div>
  {/each}
  {#each majorTicks as t (t)}
    <div class="line tier-major" style="left:{secPx(t)}px"></div>
  {/each}
</div>

<style>
  .sec-grid {
    position: absolute;
    inset: 0;
    pointer-events: none;
    z-index: 0;
  }
  .line {
    position: absolute;
    top: 0;
    bottom: 0;
    width: 1px;
    transform: translateX(-50%);
  }
  .tier-major {
    background: var(--grid-major);
  }
  .tier-sub {
    background: var(--grid-sub);
  }
  .tier-second {
    background: var(--grid-second);
  }
  .tier-half {
    background: var(--grid-half);
  }
  .tier-fine {
    background: var(--grid-fine);
  }
</style>
