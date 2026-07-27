<script lang="ts">
  import { setStudioConfig, studioConfig } from '../../studio/studioConfig'

  interface Props {
    disabled?: boolean
  }

  let { disabled = false }: Props = $props()

  let showWhenPaused = $state(true)

  studioConfig.subscribe((cfg) => {
    showWhenPaused = cfg.showSkaterLivePin
  })

  function select(show: boolean) {
    if (disabled || showWhenPaused === show) return
    setStudioConfig({ showSkaterLivePin: show })
  }
</script>

<div class="skater-pin-control" class:disabled>
  <span class="skater-pin-label">Athlete Pin</span>
  <div
    class="segment-control design-segment-control"
    role="group"
    aria-label="Athlete pin visibility when paused"
  >
    <button
      type="button"
      class="design-segment-btn"
      class:active={showWhenPaused}
      {disabled}
      title="Show pin at playhead when paused"
      onclick={() => select(true)}
    >
      Show
    </button>
    <button
      type="button"
      class="design-segment-btn"
      class:active={!showWhenPaused}
      {disabled}
      title="Hide pin when paused (always visible during playback)"
      onclick={() => select(false)}
    >
      Hide
    </button>
  </div>
</div>

<style>
  .skater-pin-control {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    margin-left: 8px;
    flex-shrink: 0;
  }
  .skater-pin-label {
    font-size: var(--type-sm);
    font-weight: 500;
    color: var(--edge);
    white-space: nowrap;
  }
  .segment-control {
    background: var(--surface-pane-faint);
  }
  .skater-pin-control.disabled {
    opacity: 0.45;
  }
  .design-segment-btn:disabled {
    cursor: default;
  }
</style>
