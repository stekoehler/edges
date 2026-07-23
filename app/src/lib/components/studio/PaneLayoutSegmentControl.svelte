<script lang="ts">
  import {
    setPaneLayoutMode,
    studioConfig,
    type PaneLayoutMode,
  } from '../../studio/studioConfig'

  interface Props {
    disabled?: boolean
  }

  let { disabled = false }: Props = $props()

  let mode = $state<PaneLayoutMode>('docked')

  studioConfig.subscribe((cfg) => {
    mode = cfg.paneLayoutMode
  })

  function select(next: PaneLayoutMode) {
    if (disabled || mode === next) return
    setPaneLayoutMode(next)
  }
</script>

<div class="segment-control design-segment-control" role="group" aria-label="Pane layout">
  {#each ['docked', 'floating'] as layout (layout)}
    <button
      type="button"
      class="design-segment-btn"
      class:active={mode === layout}
      {disabled}
      onclick={() => select(layout as PaneLayoutMode)}
    >
      {layout === 'docked' ? 'Fixed' : 'Floating'}
    </button>
  {/each}
</div>

<style>
  .segment-control {
    margin-left: 10px;
    background: var(--surface-pane-faint);
  }
  .design-segment-btn:disabled {
    opacity: 0.45;
    cursor: default;
  }
</style>
