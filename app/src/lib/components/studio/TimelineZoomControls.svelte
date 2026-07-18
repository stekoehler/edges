<script lang="ts">
  import {
    setTimelineZoomLevel,
    sliderFromZoom,
    TIMELINE_ZOOM_MAX,
    TIMELINE_ZOOM_MIN,
    timelineZoom,
    zoomFromSlider,
    zoomTimelineAtPlayhead,
  } from '../../studio/timelineView'

  interface Props {
    playheadSec: number
    durationSec: number
  }

  let { playheadSec, durationSec }: Props = $props()

  let zoom = $state(1)

  timelineZoom.subscribe((z) => {
    zoom = z
  })

  const sliderVal = $derived(sliderFromZoom(zoom))
  const zoomLabel = $derived(
    zoom < 1 ? zoom.toFixed(2).replace(/0+$/, '').replace(/\.$/, '') + '×' : zoom < 10 ? `${zoom.toFixed(1)}×` : `${Math.round(zoom)}×`,
  )

  function onZoomIn() {
    zoomTimelineAtPlayhead(1.2, playheadSec, durationSec)
  }

  function onZoomOut() {
    zoomTimelineAtPlayhead(1 / 1.2, playheadSec, durationSec)
  }

  function onSliderInput(e: Event) {
    const t = Number((e.currentTarget as HTMLInputElement).value)
    setTimelineZoomLevel(zoomFromSlider(t), playheadSec, durationSec)
  }
</script>

<div class="zoom-controls">
  <button type="button" class="chip" title="Zoom out (playhead anchored)" onclick={onZoomOut} disabled={zoom <= TIMELINE_ZOOM_MIN}>
    −
  </button>
  <input
    type="range"
    class="zoom-slider"
    min="0"
    max="1"
    step="0.01"
    value={sliderVal}
    title="Timeline zoom (⌘/Ctrl + scroll to zoom · scroll to pan when zoomed)"
    oninput={onSliderInput}
  />
  <button
    type="button"
    class="chip"
    title="Zoom in (playhead anchored)"
    onclick={onZoomIn}
    disabled={zoom >= TIMELINE_ZOOM_MAX}
  >
    +
  </button>
  <span class="zoom-readout data">{zoomLabel}</span>
</div>

<style>
  .zoom-controls {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    margin-left: auto;
    flex-shrink: 0;
  }
  .chip {
    border: 1px solid rgba(185, 215, 234, 0.65);
    background: rgba(255, 255, 255, 0.45);
    padding: 1px 6px;
    font-size: 10px;
    line-height: 1.3;
    color: var(--ink);
    border-radius: 0;
    font-family: inherit;
    cursor: pointer;
  }
  .chip:disabled {
    opacity: 0.35;
    cursor: not-allowed;
  }
  .zoom-slider {
    width: 52px;
    height: 12px;
    accent-color: var(--lane, #4a6278);
    cursor: pointer;
  }
  .zoom-readout {
    font-size: 8px;
    opacity: 0.75;
    min-width: 22px;
    text-align: right;
  }
</style>
