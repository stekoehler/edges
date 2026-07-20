<script lang="ts">
  import type { Snippet } from 'svelte'

  interface Props {
    title: string
    x: number
    y: number
    w: number
    h: number
    zIndex?: number
    dock?: 'bottom' | null
    headerEnd?: Snippet
    onMove?: (x: number, y: number) => void
    onMoveEnd?: (x: number, y: number) => void
    onResize?: (w: number, h: number) => void
    onResizeEnd?: (w: number, h: number) => void
    onFocus?: () => void
    children: Snippet
  }

  let {
    title,
    x,
    y,
    w,
    h,
    zIndex = 10,
    dock = null,
    headerEnd,
    onMove,
    onMoveEnd,
    onResize,
    onResizeEnd,
    onFocus,
    children,
  }: Props = $props()

  let dragging = $state(false)
  let resizing = $state(false)
  let dragOx = 0
  let dragOy = 0
  let lastDragX = 0
  let lastDragY = 0
  let startW = 0
  let startH = 0
  let lastResizeW = 0
  let lastResizeH = 0

  function focusPane() {
    onFocus?.()
  }

  function isPaneDragTarget(target: EventTarget | null): boolean {
    if (!(target instanceof HTMLElement)) return false
    return !target.closest('button, a, input, select, textarea, [role="slider"], .resize')
  }

  function onHeaderDown(e: MouseEvent) {
    if (!isPaneDragTarget(e.target)) return
    focusPane()
    dragging = true
    dragOx = e.clientX - x
    dragOy = e.clientY - y
    lastDragX = x
    lastDragY = y
    e.preventDefault()
  }

  function onResizeDown(e: MouseEvent) {
    focusPane()
    resizing = true
    dragOx = e.clientX
    dragOy = e.clientY
    startW = w
    startH = h
    lastResizeW = w
    lastResizeH = h
    e.preventDefault()
    e.stopPropagation()
  }

  function onWindowMove(e: MouseEvent) {
    if (dragging && onMove) {
      lastDragX = e.clientX - dragOx
      lastDragY = e.clientY - dragOy
      onMove(lastDragX, lastDragY)
    }
    if (resizing && onResize) {
      lastResizeW = Math.max(200, startW + (e.clientX - dragOx))
      lastResizeH = Math.max(120, startH + (e.clientY - dragOy))
      onResize(lastResizeW, lastResizeH)
    }
  }

  function onWindowUp() {
    if (dragging && onMoveEnd) onMoveEnd(lastDragX, lastDragY)
    if (resizing && onResizeEnd) onResizeEnd(lastResizeW, lastResizeH)
    dragging = false
    resizing = false
  }
  function onPaneDown(e: MouseEvent) {
    if (!isPaneDragTarget(e.target)) return
    focusPane()
  }
</script>

<svelte:window onmousemove={onWindowMove} onmouseup={onWindowUp} />

<!-- svelte-ignore a11y_no_static_element_interactions -->
<div
  class="pane"
  class:dragging
  class:resizing
  class:dock-bottom={dock === 'bottom'}
  style="left:{x}px;top:{y}px;width:{w}px;height:{h}px;z-index:{zIndex}"
  role="region"
  aria-label={title}
  onmousedowncapture={onPaneDown}
>
  <!-- svelte-ignore a11y_no_static_element_interactions -->
  <div class="header" onmousedown={onHeaderDown}>
    <span class="title">{title}</span>
    {#if headerEnd}
      <div class="header-end">
        {@render headerEnd()}
      </div>
    {/if}
  </div>
  <div class="body pane-fill">
    {@render children()}
  </div>
  <!-- svelte-ignore a11y_no_static_element_interactions -->
  <div class="resize" onmousedown={onResizeDown} aria-hidden="true"></div>
</div>

<style>
  .pane {
    position: absolute;
    display: flex;
    flex-direction: column;
    background: var(--glass-bg);
    backdrop-filter: blur(28px) saturate(1.4);
    -webkit-backdrop-filter: blur(28px) saturate(1.4);
    border: 1px solid var(--glass-border);
    border-top: 1px solid var(--glass-highlight);
    border-radius: 10px;
    box-shadow:
      0 24px 48px -12px rgba(46, 74, 99, 0.2),
      0 8px 16px -8px rgba(46, 74, 99, 0.12);
    overflow: hidden;
    transform: translateY(0);
    transition: box-shadow 0.2s ease, transform 0.2s ease;
  }
  .pane.dragging,
  .pane.resizing {
    transform: translateY(-4px);
    box-shadow:
      0 32px 64px -14px rgba(46, 74, 99, 0.26),
      0 12px 24px -10px rgba(46, 74, 99, 0.16);
  }
  .pane.dock-bottom {
    border-radius: 10px 10px 0 0;
    border-bottom: none;
  }
  .header {
    cursor: grab;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    padding: 6px 10px 6px 14px;
    font-size: 10px;
    font-weight: 500;
    letter-spacing: 1.4px;
    text-transform: uppercase;
    color: var(--edge);
    border-bottom: 1px solid rgba(185, 215, 234, 0.35);
    background: var(--glass-bg-header);
    user-select: none;
    flex: 0 0 auto;
    min-height: 34px;
  }
  .header:has(.header-end) {
    container-type: inline-size;
    container-name: pane-header;
  }
  .title {
    flex: 0 0 auto;
  }
  @container pane-header (max-width: 340px) {
    .header:has(.header-end) .title {
      position: absolute;
      width: 1px;
      height: 1px;
      padding: 0;
      margin: -1px;
      overflow: hidden;
      clip: rect(0, 0, 0, 0);
      white-space: nowrap;
      border: 0;
    }
  }
  .header-end {
    flex: 1;
    min-width: 0;
    display: flex;
    justify-content: flex-end;
    text-transform: none;
    letter-spacing: normal;
    font-weight: 400;
  }
  .header:active {
    cursor: grabbing;
  }
  .body {
    flex: 1;
    min-height: 0;
    overflow: hidden;
  }
  .resize {
    position: absolute;
    right: 2px;
    bottom: 2px;
    width: 14px;
    height: 14px;
    cursor: nwse-resize;
    z-index: 2;
    border-right: 2px solid rgba(118, 159, 205, 0.45);
    border-bottom: 2px solid rgba(118, 159, 205, 0.45);
  }
</style>
