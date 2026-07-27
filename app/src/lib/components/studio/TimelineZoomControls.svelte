<script lang="ts">
  import {
    formatZoomLevel,
    parseZoomLevel,
    setTimelineZoomLevel,
    stepTimelineZoomIn,
    stepTimelineZoomOut,
    TIMELINE_ZOOM_MAX,
    TIMELINE_ZOOM_MIN,
    timelineZoom,
    resetTimelineView,
  } from '../../studio/timelineView'

  interface Props {
    playheadSec: number
    durationSec: number
  }

  let { playheadSec, durationSec }: Props = $props()

  let zoom = $state(1)
  let editing = $state(false)
  let draft = $state('')

  timelineZoom.subscribe((z) => {
    zoom = z
  })

  const display = $derived(formatZoomLevel(zoom))
  const atMin = $derived(zoom <= TIMELINE_ZOOM_MIN + 1e-6)
  const atMax = $derived(zoom >= TIMELINE_ZOOM_MAX - 1e-6)

  $effect(() => {
    if (!editing) draft = display
  })

  function applyZoom(level: number) {
    setTimelineZoomLevel(level, playheadSec, durationSec)
  }

  function onZoomOut() {
    applyZoom(stepTimelineZoomOut(zoom))
  }

  function onZoomIn() {
    applyZoom(stepTimelineZoomIn(zoom))
  }

  function beginEdit() {
    editing = true
    draft = display.replace(/×$/, '')
  }

  function commitEdit() {
    if (!editing) return
    editing = false
    const parsed = parseZoomLevel(draft)
    if (parsed != null) applyZoom(parsed)
    else draft = display
  }

  function onInputKeydown(e: KeyboardEvent) {
    if (e.key === 'Enter') {
      e.preventDefault()
      ;(e.currentTarget as HTMLInputElement).blur()
    } else if (e.key === 'Escape') {
      e.preventDefault()
      draft = display
      editing = false
      ;(e.currentTarget as HTMLInputElement).blur()
    }
  }

  function onValueDblClick() {
    resetTimelineView()
  }
</script>

<div
  class="zoom-stepper"
  title="Timeline zoom · type any value 0.25–32 · ⌘/Ctrl+scroll · double-click value for 1×"
>
  <button
    type="button"
    class="step"
    title="Zoom out (playhead anchored)"
    onclick={onZoomOut}
    disabled={atMin}
    aria-label="Zoom out"
  >
    −
  </button>
  <input
    class="zoom-value data"
    type="text"
    inputmode="decimal"
    aria-label="Timeline zoom level"
    value={editing ? draft : display}
    onfocus={beginEdit}
    oninput={(e) => {
      editing = true
      draft = (e.currentTarget as HTMLInputElement).value
    }}
    onblur={commitEdit}
    onkeydown={onInputKeydown}
    ondblclick={onValueDblClick}
  />
  <button
    type="button"
    class="step"
    title="Zoom in (playhead anchored)"
    onclick={onZoomIn}
    disabled={atMax}
    aria-label="Zoom in"
  >
    +
  </button>
</div>

<style>
  .zoom-stepper {
    display: inline-flex;
    align-items: center;
    gap: 1px;
    margin-left: auto;
    flex-shrink: 0;
    height: 18px;
    min-width: 0;
    border: 1px solid var(--border-frost);
    background: var(--surface-frost);
    border-radius: var(--control-radius);
    padding: 0 1px;
  }
  .zoom-stepper:focus-within {
    border-color: var(--active-accent-border);
    box-shadow: var(--focus-accent-ring);
  }
  .zoom-stepper:focus-within:has(:focus-visible) {
    box-shadow: var(--focus-ring-strong);
  }
  .step {
    flex: 0 0 auto;
    width: 14px;
    height: 16px;
    padding: 0;
    border: none;
    border-radius: var(--control-radius-inner);
    background: transparent;
    color: var(--edge);
    font-size: var(--type-sm);
    line-height: 1;
    cursor: pointer;
    font-family: inherit;
  }
  .step:hover:not(:disabled) {
    background: var(--hover-accent);
    color: var(--ink);
  }
  .step:disabled {
    opacity: 0.35;
    cursor: default;
  }
  .zoom-value {
    flex: 1 1 auto;
    width: 30px;
    min-width: 0;
    border: none;
    background: transparent;
    text-align: center;
    font-size: var(--type-micro);
    font-weight: 500;
    color: var(--ink);
    padding: 0;
    font-family: inherit;
    cursor: text;
  }
  .zoom-value:focus {
    outline: none;
  }
  .zoom-value:focus-visible {
    outline: none;
  }
</style>
