<script lang="ts">
  import type { Snippet } from 'svelte'
  import { headerGlint } from '../../studio/headerGlintAction'
  import { studioTheme } from '../../studio/studioTheme'

  type DockCorner = 'tl' | 'tr' | 'bl' | 'br'
  type CollapseAxis = 'left' | 'right' | 'up' | 'down'

  interface Props {
    title: string
    x?: number
    y?: number
    w?: number
    h?: number
    zIndex?: number
    dock?: 'bottom' | null
    layoutMode?: 'floating' | 'docked'
    minimized?: boolean
    gridArea?: string
    dockCorners?: DockCorner[]
    /** Chevron points along collapse direction (dock side panes use left/right). */
    collapseAxis?: CollapseAxis
    /** Rotated vertical header when docked side pane is minimized. */
    stripEdge?: 'left' | 'right' | null
    headerStart?: Snippet
    headerEnd?: Snippet
    onMove?: (x: number, y: number) => void
    onMoveEnd?: (x: number, y: number) => void
    onResize?: (w: number, h: number) => void
    onResizeEnd?: (w: number, h: number) => void
    onFocus?: () => void
    onToggleMinimize?: () => void
    children: Snippet
  }

  let {
    title,
    x = 0,
    y = 0,
    w = 320,
    h = 240,
    zIndex = 10,
    dock = null,
    layoutMode = 'floating',
    minimized = false,
    gridArea = '',
    dockCorners = [],
    collapseAxis = 'down',
    stripEdge = null,
    headerStart,
    headerEnd,
    onMove,
    onMoveEnd,
    onResize,
    onResizeEnd,
    onFocus,
    onToggleMinimize,
    children,
  }: Props = $props()

  const isDocked = $derived(layoutMode === 'docked')
  const showCollapse = $derived(!!onToggleMinimize)
  const sideStrip = $derived(isDocked && minimized && stripEdge !== null)

  const paneKey = $derived(gridArea || title.toLowerCase().replace(/\s+/g, '-'))
  const timelineFlat = $derived(
    paneKey === 'timeline' && $studioTheme.prefs.material.gradient.kind === 'liquidGlass',
  )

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

  const floatingStyle = $derived(
    isDocked ? '' : `left:${x}px;top:${y}px;width:${w}px;height:${h}px;z-index:${zIndex}`,
  )
  const dockedStyle = $derived(isDocked && gridArea ? `grid-area:${gridArea}` : '')

  function focusPane() {
    onFocus?.()
  }

  function isPaneDragTarget(target: EventTarget | null): boolean {
    if (!(target instanceof HTMLElement)) return false
    return !target.closest(
      'button, a, input, select, textarea, label, [role="slider"], [role="tab"], [role="group"], .resize, .tabs, .bar, .design-segment-control, .tri-pane-toggle, .design-filter-btn, .view-toggle, .seg-btn, .collapse-head, .pane-collapse-btn',
    )
  }

  function onHeaderDown(e: MouseEvent) {
    if (!isPaneDragTarget(e.target)) return
    if (minimized) {
      if (!isDocked) {
        focusPane()
        dragging = true
        dragOx = e.clientX - x
        dragOy = e.clientY - y
        lastDragX = x
        lastDragY = y
        e.preventDefault()
      }
      return
    }
    if (isDocked) return
    focusPane()
    dragging = true
    dragOx = e.clientX - x
    dragOy = e.clientY - y
    lastDragX = x
    lastDragY = y
    e.preventDefault()
  }

  function onHeaderClick(e: MouseEvent) {
    if (!isPaneDragTarget(e.target)) return
    if (minimized && isDocked) {
      onToggleMinimize?.()
    }
  }

  function onHeaderKeydown(e: KeyboardEvent) {
    if (!minimized) return
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      onToggleMinimize?.()
    }
  }

  function onCollapsePointerDown(e: PointerEvent) {
    e.stopPropagation()
  }

  function onCollapseMouseDown(e: MouseEvent) {
    e.stopPropagation()
  }

  function onCollapseClick(e: MouseEvent) {
    e.stopPropagation()
    onToggleMinimize?.()
  }

  function onResizeDown(e: MouseEvent) {
    if (isDocked || minimized) return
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
    if (isDocked) return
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
    if (isDocked) return
    if (dragging && onMoveEnd) onMoveEnd(lastDragX, lastDragY)
    if (resizing && onResizeEnd) onResizeEnd(lastResizeW, lastResizeH)
    dragging = false
    resizing = false
  }

  function onBodyDown(e: MouseEvent) {
    if (!isPaneDragTarget(e.target)) return
    focusPane()
  }

  /** Chevron points in collapse direction when expanded; opposite when minimized. */
  function chevronPath(axis: CollapseAxis, expanded: boolean): string {
    if (axis === 'left') {
      return expanded ? 'M6 2 L3 5 L6 8' : 'M4 2 L7 5 L4 8'
    }
    if (axis === 'right') {
      return expanded ? 'M4 2 L7 5 L4 8' : 'M6 2 L3 5 L6 8'
    }
    if (axis === 'up') {
      return expanded ? 'M2 6 L5 3 L8 6' : 'M2 4 L5 7 L8 4'
    }
    return expanded ? 'M2 4 L5 7 L8 4' : 'M2 6 L5 3 L8 6'
  }
</script>

<svelte:window onmousemove={onWindowMove} onmouseup={onWindowUp} />

<!-- svelte-ignore a11y_no_static_element_interactions -->
<div
  class="pane"
  data-surface="pane"
  data-pane={paneKey}
  class:timeline-flat={timelineFlat}
  class:dragging={!isDocked && dragging}
  class:resizing={!isDocked && resizing}
  class:dock-bottom={dock === 'bottom'}
  class:docked={isDocked}
  class:minimized
  class:side-strip={sideStrip}
  class:strip-left={sideStrip && stripEdge === 'left'}
  class:strip-right={sideStrip && stripEdge === 'right'}
  class:dock-corners-tl={dockCorners.includes('tl')}
  class:dock-corners-tr={dockCorners.includes('tr')}
  class:dock-corners-bl={dockCorners.includes('bl')}
  class:dock-corners-br={dockCorners.includes('br')}
  style="{floatingStyle}{dockedStyle ? `;${dockedStyle}` : ''}"
  role="region"
  aria-label={title}
>
  <!-- svelte-ignore a11y_no_static_element_interactions -->
  <div
    class="header material-shell-pane-header"
    class:minimized
    class:side-strip={sideStrip}
    data-surface="paneHeader"
    use:headerGlint
    onmousedown={onHeaderDown}
    onclick={onHeaderClick}
    onkeydown={onHeaderKeydown}
    role={minimized ? 'button' : undefined}
    tabindex={minimized ? 0 : undefined}
    aria-expanded={showCollapse ? !minimized : undefined}
  >
    <span class="title">{title}</span>
    {#if headerStart && !minimized}
      <div class="header-start">
        {@render headerStart()}
      </div>
    {/if}
    <div class="header-actions">
      {#if headerEnd && !minimized}
        <div class="header-end">
          {@render headerEnd()}
        </div>
      {/if}
      {#if showCollapse}
        <button
          type="button"
          class="pane-collapse-btn"
          aria-expanded={!minimized}
          aria-label={minimized ? `Expand ${title} pane` : `Collapse ${title} pane`}
          onpointerdown={onCollapsePointerDown}
          onmousedown={onCollapseMouseDown}
          onclick={onCollapseClick}
        >
          <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true">
            <path
              d={chevronPath(collapseAxis, !minimized)}
              fill="none"
              stroke="currentColor"
              stroke-width="1.5"
              stroke-linecap="round"
              stroke-linejoin="round"
            />
          </svg>
        </button>
      {/if}
    </div>
  </div>
  <!-- svelte-ignore a11y_no_static_element_interactions -->
  <div
    class="body pane-fill material-shell-pane-body"
    class:collapsed={minimized}
    data-surface="pane"
    use:headerGlint
    onmousedown={onBodyDown}
  >
    {@render children()}
  </div>
  {#if !isDocked && !minimized}
    <!-- svelte-ignore a11y_no_static_element_interactions -->
    <div class="resize" onmousedown={onResizeDown} aria-hidden="true"></div>
  {/if}
</div>

<style>
  .pane {
    position: absolute;
    display: flex;
    flex-direction: column;
    background: var(--material-pane-bg);
    backdrop-filter: var(
      --material-pane-backdrop,
      blur(var(--material-pane-blur)) saturate(var(--material-pane-saturation))
    );
    -webkit-backdrop-filter: var(
      --material-pane-backdrop,
      blur(var(--material-pane-blur)) saturate(var(--material-pane-saturation))
    );
    border: 1px solid var(--material-pane-border);
    border-top: 1px solid var(--material-pane-highlight);
    border-radius: var(--material-pane-radius);
    box-shadow: var(--shadow-ink-pane), var(--material-pane-inset-highlight, none),
      var(--material-pane-exterior-rim, none), var(--material-pane-edge-curve, none);
    overflow: hidden;
    transform: translateY(0);
    transition: box-shadow 0.2s ease, transform 0.2s ease;
  }
  .pane.docked {
    position: relative;
    left: auto;
    top: auto;
    width: auto;
    height: auto;
    min-width: 0;
    min-height: 0;
    z-index: auto;
    border-radius: 0;
    box-shadow: none;
    transform: none;
    transition: none;
    overflow: hidden;
    backdrop-filter: var(
      --material-pane-backdrop-docked,
      var(
        --material-pane-backdrop,
        blur(var(--material-pane-blur)) saturate(var(--material-pane-saturation))
      )
    );
    -webkit-backdrop-filter: var(
      --material-pane-backdrop-docked,
      var(
        --material-pane-backdrop,
        blur(var(--material-pane-blur)) saturate(var(--material-pane-saturation))
      )
    );
  }
  .pane.docked.dock-corners-tl {
    border-top-left-radius: var(--material-pane-radius);
  }
  .pane.docked.dock-corners-tr {
    border-top-right-radius: var(--material-pane-radius);
  }
  .pane.docked.dock-corners-bl {
    border-bottom-left-radius: var(--material-pane-radius);
  }
  .pane.docked.dock-corners-br {
    border-bottom-right-radius: var(--material-pane-radius);
  }
  /* Liquid-glass exterior rim — docked exterior corners only (not interior flush joints). */
  .pane.docked:is(.dock-corners-tl, .dock-corners-tr, .dock-corners-bl, .dock-corners-br) {
    box-shadow: var(--material-pane-inset-highlight, none),
      var(--material-pane-exterior-rim-docked, none), var(--material-pane-edge-curve-docked, none);
  }
  .pane:not(.docked) > .header:not(.minimized) {
    border-radius: var(--material-pane-radius) var(--material-pane-radius) 0 0;
    overflow: hidden;
  }
  .pane.docked.dock-corners-tl > .header {
    border-top-left-radius: var(--material-pane-radius);
  }
  .pane.docked.dock-corners-tr > .header {
    border-top-right-radius: var(--material-pane-radius);
  }
  .pane.docked.minimized:not(.side-strip) .header {
    border-bottom: none;
  }
  .pane.dragging,
  .pane.resizing {
    transform: translateY(-4px);
    box-shadow: var(--shadow-ink-pane-lift);
  }
  .pane.dock-bottom {
    border-radius: var(--material-pane-radius) var(--material-pane-radius) 0 0;
    border-bottom: none;
  }
  .header {
    cursor: grab;
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 6px 10px 6px 14px;
    font-size: var(--type-sm);
    font-weight: 500;
    letter-spacing: 1.4px;
    text-transform: uppercase;
    color: var(--edge);
    border-bottom: 1px solid var(--material-pane-header-divider, var(--border-frost-subtle));
    background: transparent;
    -webkit-mask-image: var(--material-pane-header-mask, none);
    mask-image: var(--material-pane-header-mask, none);
    backdrop-filter: var(
      --material-pane-header-backdrop,
      var(--material-pane-backdrop, none)
    );
    -webkit-backdrop-filter: var(
      --material-pane-header-backdrop,
      var(--material-pane-backdrop, none)
    );
    user-select: none;
    flex: 0 0 auto;
    min-height: var(--pane-header-min-height);
    overflow: visible;
    z-index: 1;
  }
  .pane.docked .header:not(.minimized) {
    cursor: default;
    backdrop-filter: var(
      --material-pane-header-backdrop-docked,
      var(
        --material-pane-header-backdrop,
        var(--material-pane-backdrop-docked, var(--material-pane-backdrop, none))
      )
    );
    -webkit-backdrop-filter: var(
      --material-pane-header-backdrop-docked,
      var(
        --material-pane-header-backdrop,
        var(--material-pane-backdrop-docked, var(--material-pane-backdrop, none))
      )
    );
  }
  .header.minimized {
    cursor: pointer;
  }
  .header:has(.header-end),
  .header:has(.header-start) {
    container-type: inline-size;
    container-name: pane-header;
  }
  .title {
    flex: 0 0 auto;
  }
  .header-actions {
    flex: 1;
    min-width: 0;
    display: flex;
    align-items: center;
    justify-content: flex-end;
    gap: 8px;
  }
  @container pane-header (max-width: 340px) {
    .header:has(.header-end) .title,
    .header:has(.header-start) .title {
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
  .header-start {
    flex: 0 0 auto;
    display: flex;
    align-items: center;
    text-transform: none;
    letter-spacing: normal;
    font-weight: 400;
  }
  .header-end {
    flex: 0 1 auto;
    min-width: 0;
    display: flex;
    justify-content: flex-end;
    text-transform: none;
    letter-spacing: normal;
    font-weight: 400;
  }
  .header:active:not(.minimized) {
    cursor: grabbing;
  }

  /* Minimized side columns — vertical title strip along screen edge */
  .pane.docked.side-strip {
    overflow: hidden;
  }
  .pane.docked.side-strip .header.side-strip {
    flex: 1;
    min-height: 0;
    flex-direction: column;
    align-items: center;
    justify-content: flex-start;
    gap: 6px;
    padding: 8px 0;
    border-bottom: none;
  }
  .pane.docked.side-strip .header-actions {
    flex: 0 0 auto;
    flex-direction: column;
    justify-content: flex-start;
  }
  .pane.docked.side-strip .title {
    flex: 1;
    display: flex;
    align-items: center;
    justify-content: center;
    writing-mode: vertical-lr;
    text-orientation: mixed;
    letter-spacing: 2px;
    line-height: 1;
    padding: 4px 0;
  }
  .pane.docked.side-strip.strip-left .title {
    transform: rotate(180deg);
  }

  .body {
    flex: 1;
    min-height: 0;
    overflow: hidden;
    border-radius: 0 0 var(--material-pane-radius) var(--material-pane-radius);
    opacity: 1;
    transition:
      opacity var(--pane-body-fade-duration) var(--pane-collapse-ease),
      max-height var(--pane-collapse-duration) var(--pane-collapse-ease);
  }
  .pane.docked .body {
    border-radius: 0;
  }
  .pane.docked.dock-corners-bl .body:not(.collapsed) {
    border-bottom-left-radius: var(--material-pane-radius);
  }
  .pane.docked.dock-corners-br .body:not(.collapsed) {
    border-bottom-right-radius: var(--material-pane-radius);
  }
  .body.collapsed {
    flex: 0 0 0;
    max-height: 0;
    opacity: 0;
    overflow: hidden;
    pointer-events: none;
  }
  .pane.dock-bottom .body {
    border-radius: 0;
  }
  .resize {
    position: absolute;
    right: 2px;
    bottom: 2px;
    width: 14px;
    height: 14px;
    cursor: nwse-resize;
    z-index: 2;
    border-right: 2px solid var(--border-neutral);
    border-bottom: 2px solid var(--border-neutral);
    border-bottom-right-radius: max(0px, calc(var(--material-pane-radius) - 2px));
  }

  /* Liquid-glass timeline — skip pane lens only; keep same frost shell as sibling panes. */
  .pane.timeline-flat::before {
    display: none;
  }
  .pane.timeline-flat.docked:is(.dock-corners-tl, .dock-corners-tr, .dock-corners-bl, .dock-corners-br) {
    box-shadow: var(--material-pane-exterior-rim-docked, none);
  }
  .pane.timeline-flat :global(.row-label.material-shell-chrome::before),
  .pane.timeline-flat :global(.row-label.material-shell-chrome::after) {
    background-image: none;
    opacity: 0;
  }
  .pane.timeline-flat :global(.wave-lane) {
    background: none;
  }

  @media (prefers-reduced-motion: reduce) {
    .body {
      transition: none !important;
    }
  }
</style>
