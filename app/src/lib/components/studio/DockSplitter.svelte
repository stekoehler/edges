<script lang="ts">
  import { DOCK_SPLITTER_HIT } from '../../studio/dockLayout'

  interface Props {
    axis: 'vertical' | 'horizontal'
    /** Leading edge of the gutter (px from studio left or top). */
    position: number
    /** Span along the perpendicular axis. */
    span: number
    hidden?: boolean
    onDrag: (deltaPx: number) => void
    onDragEnd?: () => void
  }

  let { axis, position, span, hidden = false, onDrag, onDragEnd }: Props = $props()

  let dragging = $state(false)
  let lastPos = 0

  function onPointerDown(e: PointerEvent) {
    if (hidden) return
    dragging = true
    lastPos = axis === 'vertical' ? e.clientX : e.clientY
    ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
    e.preventDefault()
  }

  function onPointerMove(e: PointerEvent) {
    if (!dragging) return
    const pos = axis === 'vertical' ? e.clientX : e.clientY
    const delta = pos - lastPos
    if (delta !== 0) {
      onDrag(delta)
      lastPos = pos
    }
  }

  function onPointerUp(e: PointerEvent) {
    if (!dragging) return
    dragging = false
    try {
      ;(e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId)
    } catch {
      /* ignore */
    }
    onDragEnd?.()
  }
</script>

<!-- svelte-ignore a11y_no_static_element_interactions -->
<div
  class="dock-splitter"
  class:vertical={axis === 'vertical'}
  class:horizontal={axis === 'horizontal'}
  class:hidden
  class:dragging
  style={axis === 'vertical'
    ? `left:${position - DOCK_SPLITTER_HIT / 2}px;top:0;height:${span}px;width:${DOCK_SPLITTER_HIT}px`
    : `top:${position - DOCK_SPLITTER_HIT / 2}px;left:0;width:${span}px;height:${DOCK_SPLITTER_HIT}px`}
  role="separator"
  aria-orientation={axis === 'vertical' ? 'vertical' : 'horizontal'}
  aria-hidden={hidden}
  onpointerdown={onPointerDown}
  onpointermove={onPointerMove}
  onpointerup={onPointerUp}
  onpointercancel={onPointerUp}
></div>

<style>
  .dock-splitter {
    position: absolute;
    z-index: 40;
    touch-action: none;
    background: transparent;
  }
  .dock-splitter.hidden {
    display: none;
    pointer-events: none;
  }
  .dock-splitter.vertical {
    cursor: col-resize;
  }
  .dock-splitter.horizontal {
    cursor: row-resize;
  }
  .dock-splitter::after {
    content: '';
    position: absolute;
    background: transparent;
    transition: background 0.15s ease;
  }
  .dock-splitter.vertical::after {
    top: 0;
    bottom: 0;
    left: 50%;
    width: 1px;
    transform: translateX(-50%);
    background: var(--border-frost-subtle);
    opacity: 0;
  }
  .dock-splitter.horizontal::after {
    left: 0;
    right: 0;
    top: 50%;
    height: 1px;
    transform: translateY(-50%);
    background: var(--border-frost-subtle);
    opacity: 0;
  }
  .dock-splitter:hover::after,
  .dock-splitter.dragging::after {
    opacity: 1;
    background: var(--fill-accent-medium);
  }
</style>
