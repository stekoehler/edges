<script lang="ts">
  import {
    WORDMARK_HANDOFF_BRANCHES,
    WORDMARK_HANDOFF_VIEWBOX,
  } from '../../brand/wordmarkHandoffPaths'
</script>

<div class="handoff" aria-hidden="true">
  <div class="handoff-veil"></div>
  <svg
    class="handoff-blade"
    viewBox={WORDMARK_HANDOFF_VIEWBOX}
    preserveAspectRatio="xMidYMid meet"
    aria-hidden="true"
  >
    {#each WORDMARK_HANDOFF_BRANCHES as branch (branch.branch)}
      <path
        class="handoff-path"
        d={branch.d}
        fill="none"
        stroke="currentColor"
        stroke-width="0.026"
        stroke-linecap="round"
        stroke-linejoin="round"
        pathLength="1"
      />
    {/each}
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
  .handoff-blade {
    position: relative;
    z-index: 1;
    width: min(92vw, 920px);
    height: auto;
    color: var(--ink);
    opacity: 0.9;
  }
  .handoff-path {
    stroke-dasharray: 1;
    stroke-dashoffset: 1;
    animation: handoff-draw 0.92s cubic-bezier(0.33, 1, 0.38, 1) 0.08s forwards;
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
  @media (prefers-reduced-motion: reduce) {
    .handoff {
      display: none;
    }
  }
</style>
