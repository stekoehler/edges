<script lang="ts">
  import {
    WORDMARK_TRACE_D,
    WORDMARK_TRACE_VIEWBOX,
  } from '../../brand/wordmarkTracePath'
  import type { SurfaceHandoffDirection } from '../../studio/surfaceHandoff'

  interface Props {
    direction: SurfaceHandoffDirection
  }

  let { direction }: Props = $props()
</script>

<div
  class="handoff"
  class:to-library={direction === 'to-library'}
  aria-hidden="true"
>
  <div class="handoff-veil"></div>
  <svg
    class="handoff-blade"
    viewBox={WORDMARK_TRACE_VIEWBOX}
    preserveAspectRatio="xMidYMid meet"
    aria-hidden="true"
  >
    <path
      class="handoff-path"
      d={WORDMARK_TRACE_D}
      fill="none"
      stroke="currentColor"
      stroke-width="2.5"
      stroke-linecap="round"
      stroke-linejoin="round"
      pathLength="1"
    />
    <path
      class="handoff-path handoff-path--echo"
      d={WORDMARK_TRACE_D}
      fill="none"
      stroke="currentColor"
      stroke-width="7"
      stroke-linecap="round"
      stroke-linejoin="round"
      opacity="0.16"
      pathLength="1"
    />
  </svg>
</div>

<style>
  .handoff {
    position: fixed;
    inset: 0;
    z-index: 1600;
    pointer-events: none;
    display: flex;
    align-items: center;
    justify-content: center;
    animation: handoff-fade-in 0.22s cubic-bezier(0.22, 1, 0.36, 1) both;
  }
  .handoff.to-library {
    animation-direction: reverse;
    animation-duration: 0.28s;
  }
  .handoff-veil {
    position: absolute;
    inset: 0;
    background:
      radial-gradient(ellipse 90% 60% at 50% 45%, var(--surface-ice-spotlight) 0%, transparent 62%),
      color-mix(in oklch, var(--canvas-void) 72%, transparent);
    backdrop-filter: blur(10px) saturate(1.05);
    -webkit-backdrop-filter: blur(10px) saturate(1.05);
    animation: handoff-veil-out 0.72s cubic-bezier(0.22, 1, 0.36, 1) 0.48s forwards;
  }
  .handoff.to-library .handoff-veil {
    animation-name: handoff-veil-in;
    animation-delay: 0s;
    animation-duration: 0.28s;
  }
  .handoff-blade {
    position: relative;
    z-index: 1;
    width: min(92vw, 920px);
    height: auto;
    color: var(--ink);
    opacity: 0.9;
    filter: drop-shadow(0 0 14px color-mix(in oklch, var(--accent) 38%, transparent));
  }
  .handoff.to-library .handoff-blade {
    opacity: 0.78;
  }
  .handoff-path {
    stroke-dasharray: 1;
    stroke-dashoffset: 1;
    animation: handoff-draw 0.92s cubic-bezier(0.33, 1, 0.38, 1) 0.08s forwards;
  }
  .handoff-path--echo {
    animation-duration: 1.08s;
    animation-delay: 0.04s;
  }
  .handoff.to-library .handoff-path {
    animation-direction: reverse;
    animation-duration: 0.72s;
  }
  @keyframes handoff-draw {
    to {
      stroke-dashoffset: 0;
    }
  }
  @keyframes handoff-fade-in {
    from {
      opacity: 0;
    }
    to {
      opacity: 1;
    }
  }
  @keyframes handoff-veil-out {
    to {
      opacity: 0;
      backdrop-filter: blur(0px);
      -webkit-backdrop-filter: blur(0px);
    }
  }
  @keyframes handoff-veil-in {
    from {
      opacity: 0;
    }
    to {
      opacity: 1;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .handoff {
      display: none;
    }
  }
</style>
