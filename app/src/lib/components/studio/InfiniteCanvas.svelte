<script lang="ts">
  import type { Snippet } from 'svelte'

  interface Props {
    children: Snippet
    overlay?: Snippet
  }

  let { children, overlay }: Props = $props()

  let panX = $state(0)
  let panY = $state(0)
  let zoom = $state(1)
  let panning = $state(false)
  let panOx = 0
  let panOy = 0

  let containerEl: HTMLDivElement | undefined = $state()

  function onBgDown(e: MouseEvent) {
    if (e.button !== 0 || (e.target as HTMLElement).closest('.sheet-anchor')) return
    panning = true
    panOx = e.clientX - panX
    panOy = e.clientY - panY
  }

  function onMove(e: MouseEvent) {
    if (!panning) return
    panX = e.clientX - panOx
    panY = e.clientY - panOy
  }

  function onUp() {
    panning = false
  }

  function onWheel(e: WheelEvent) {
    e.preventDefault()
    if (!containerEl) return
    const rect = containerEl.getBoundingClientRect()
    const mx = e.clientX - rect.left
    const my = e.clientY - rect.top
    const originX = rect.width * 0.5
    const originY = rect.height * 0.5
    const delta = e.deltaY > 0 ? 0.92 : 1.08
    const newZoom = Math.min(2.5, Math.max(0.35, zoom * delta))
    const ratio = newZoom / zoom
    panX = panX + (mx - originX - panX) * (1 - ratio)
    panY = panY + (my - originY - panY) * (1 - ratio)
    zoom = newZoom
  }
</script>

<svelte:window onmousemove={onMove} onmouseup={onUp} />

<!-- svelte-ignore a11y_no_static_element_interactions -->
<div
  class="canvas"
  bind:this={containerEl}
  onmousedown={onBgDown}
  onwheel={onWheel}
  class:panning
>
  <div
    class="world"
    style="transform: translate({panX}px, {panY}px) scale({zoom})"
  >
    <div class="sheet-anchor">
      {@render children()}
    </div>
    {#if overlay}
      <div class="overlay-layer">
        {@render overlay()}
      </div>
    {/if}
  </div>
</div>

<style>
  .canvas {
    position: absolute;
    inset: 0;
    overflow: hidden;
    background: var(--canvas-void);
    background-image:
      radial-gradient(ellipse 120% 80% at 50% 0%, rgba(247, 251, 252, 0.9) 0%, transparent 55%),
      radial-gradient(circle at 1px 1px, rgba(118, 159, 205, 0.12) 1px, transparent 0);
    background-size: 100% 100%, 28px 28px;
    cursor: grab;
  }
  .canvas.panning {
    cursor: grabbing;
  }
  .world {
    position: absolute;
    left: 50%;
    top: 50%;
    transform-origin: 0 0;
    will-change: transform;
  }
  .sheet-anchor {
    position: relative;
  }
  .overlay-layer {
    position: absolute;
    left: 0;
    top: 0;
    width: 100%;
    height: 100%;
    pointer-events: none;
  }
  .overlay-layer :global(*) {
    pointer-events: auto;
  }
</style>
