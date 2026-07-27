<script lang="ts">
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
  <svg class="handoff-blade" viewBox="0 0 800 200" preserveAspectRatio="none" aria-hidden="true">
    <path
      class="handoff-path"
      d="M -40 150 C 120 40, 280 120, 420 70 S 620 30, 840 90"
      fill="none"
      stroke="currentColor"
      stroke-width="2"
      stroke-linecap="round"
      pathLength="1"
    />
    <path
      class="handoff-path handoff-path--echo"
      d="M -40 150 C 120 40, 280 120, 420 70 S 620 30, 840 90"
      fill="none"
      stroke="currentColor"
      stroke-width="6"
      stroke-linecap="round"
      opacity="0.18"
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
    animation: handoff-veil-out 0.62s cubic-bezier(0.22, 1, 0.36, 1) 0.34s forwards;
  }
  .handoff.to-library .handoff-veil {
    animation-name: handoff-veil-in;
    animation-delay: 0s;
    animation-duration: 0.24s;
  }
  .handoff-blade {
    position: relative;
    z-index: 1;
    width: min(92vw, 920px);
    height: auto;
    color: var(--ink);
    opacity: 0.88;
    filter: drop-shadow(0 0 12px color-mix(in oklch, var(--accent) 35%, transparent));
  }
  .handoff.to-library .handoff-blade {
    transform: scaleX(-1);
    opacity: 0.65;
  }
  .handoff-path {
    stroke-dasharray: 1;
    stroke-dashoffset: 1;
    animation: handoff-draw 0.58s cubic-bezier(0.33, 1, 0.38, 1) 0.06s forwards;
  }
  .handoff-path--echo {
    animation-duration: 0.72s;
    animation-delay: 0.02s;
  }
  .handoff.to-library .handoff-path {
    animation-direction: reverse;
    animation-duration: 0.42s;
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
