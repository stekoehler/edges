<script lang="ts">
  import type { Snippet } from 'svelte'
  import { headerGlint } from '../../studio/headerGlintAction'
  import type { PaneRect } from '../../studio/layout'
  import type { FloatPaneMotionPhase } from '../../studio/floatPaneMotion'
  import { studioTheme } from '../../studio/studioTheme'

  type DockCorner = 'tl' | 'tr' | 'bl' | 'br'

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
    /** Rotated vertical header when docked side pane is minimized. */
    stripEdge?: 'left' | 'right' | null
    /** Shrink-to-rail motion (floating mode only). */
    floatAnim?: {
      phase: FloatPaneMotionPhase
      to: PaneRect
      durationMs: number
      fadeMs: number
    } | null
    onFloatAnimEnd?: () => void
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
    stripEdge = null,
    floatAnim = null,
    onFloatAnimEnd,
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
  const showCollapse = $derived(!!onToggleMinimize && !floatAnim)
  const sideStrip = $derived(isDocked && minimized && stripEdge !== null)
  const floatMotion = $derived(!isDocked && floatAnim ? floatAnim : null)

  const paneKey = $derived(gridArea || title.toLowerCase().replace(/\s+/g, '-'))
  const timelineFlat = $derived(
    paneKey === 'timeline' && $studioTheme.prefs.material.gradient.kind === 'liquidGlass',
  )

  let paneEl = $state<HTMLDivElement | null>(null)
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
  let animArmed = $state(false)
  let animRect = $state<PaneRect | null>(null)
  let animGen = 0
  let animEndGen = 0

  $effect(() => {
    const anim = floatAnim
    if (!anim) {
      animArmed = false
      animRect = null
      return
    }
    const gen = ++animGen
    animArmed = false
    animRect = null
    const to = anim.to
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        if (gen !== animGen) return
        animRect = to
        animArmed = true
      })
    })
  })

  $effect(() => {
    if (!animArmed || !floatMotion) return
    const gen = animGen
    const timeout = window.setTimeout(() => {
      if (gen !== animGen || animEndGen === gen) return
      animEndGen = gen
      onFloatAnimEnd?.()
    }, floatMotion.durationMs + 40)
    return () => window.clearTimeout(timeout)
  })

  const layout = $derived.by(() => {
    if (animArmed && animRect) return animRect
    return { x, y, w, h }
  })

  const motionStyle = $derived(
    floatMotion
      ? `--float-pane-motion-duration:${floatMotion.durationMs}ms;--float-pane-motion-fade:${floatMotion.fadeMs}ms`
      : '',
  )

  const floatingStyle = $derived(
    isDocked
      ? ''
      : `left:${layout.x}px;top:${layout.y}px;width:${layout.w}px;height:${layout.h}px;z-index:${zIndex}${motionStyle ? `;${motionStyle}` : ''}`,
  )
  const dockedStyle = $derived(isDocked && gridArea ? `grid-area:${gridArea}` : '')

  function onPaneTransitionEnd(e: TransitionEvent) {
    if (!floatMotion || !animArmed || !animRect) return
    if (e.currentTarget !== paneEl) return
    if (e.propertyName !== 'height') return
    if (animEndGen === animGen) return
    animEndGen = animGen
    onFloatAnimEnd?.()
  }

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
    if (floatMotion) return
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
    if (floatMotion) return
    onToggleMinimize?.()
  }

  function onResizeDown(e: MouseEvent) {
    if (floatMotion || isDocked || minimized) return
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
</script>

<svelte:window onmousemove={onWindowMove} onmouseup={onWindowUp} />

<!-- svelte-ignore a11y_no_static_element_interactions -->
<div
  bind:this={paneEl}
  class="pane"
  data-surface="pane"
  data-pane={paneKey}
  class:timeline-flat={timelineFlat}
  class:dragging={!isDocked && dragging}
  class:resizing={!isDocked && resizing}
  class:float-anim={animArmed && !!floatMotion}
  class:float-anim--collapsing={animArmed && floatMotion?.phase === 'collapsing'}
  class:float-anim--expanding={animArmed && floatMotion?.phase === 'expanding'}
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
  ontransitionend={onPaneTransitionEnd}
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
          aria-label={minimized ? `Expand ${title} pane` : `Minimize ${title} pane`}
          onpointerdown={onCollapsePointerDown}
          onmousedown={onCollapseMouseDown}
          onclick={onCollapseClick}
        >
          <span
            class="pane-minimize-glyph"
            class:is-expand={minimized}
            aria-hidden="true"
          >{minimized ? '+' : '_'}</span>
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
  {#if !isDocked && !minimized && !floatMotion}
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
  .pane:not(.docked).float-anim {
    transition:
      left var(--float-pane-motion-duration) var(--pane-collapse-ease),
      top var(--float-pane-motion-duration) var(--pane-collapse-ease),
      width var(--float-pane-motion-duration) var(--pane-collapse-ease),
      height var(--float-pane-motion-duration) var(--pane-collapse-ease),
      opacity var(--float-pane-motion-fade) var(--pane-collapse-ease);
    transform: none;
    box-shadow: var(--shadow-ink-pane);
  }
  .pane.float-anim--collapsing .body,
  .pane.float-anim--collapsing .header-start,
  .pane.float-anim--collapsing .header-end,
  .pane.float-anim--collapsing .pane-collapse-btn,
  .pane.float-anim--collapsing .title {
    opacity: 0;
    transition: opacity var(--float-pane-motion-fade) var(--pane-collapse-ease);
  }
  .pane.float-anim--expanding .body {
    opacity: 0;
    pointer-events: none;
  }
  .pane.float-anim--collapsing .resize {
    display: none;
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
    .pane:not(.docked).float-anim {
      transition: none !important;
    }
    .pane.float-anim--collapsing .body,
    .pane.float-anim--collapsing .header-start,
    .pane.float-anim--collapsing .header-end,
    .pane.float-anim--collapsing .pane-collapse-btn,
    .pane.float-anim--collapsing .title {
      transition: none !important;
    }
  }
</style>
