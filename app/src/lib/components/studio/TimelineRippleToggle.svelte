<script lang="ts">
  import { setStudioConfig, studioConfig } from '../../store'

  let rippleTimelineMoves = $state(true)

  studioConfig.subscribe((cfg) => {
    rippleTimelineMoves = cfg.rippleTimelineMoves
  })
</script>

<button
  type="button"
  class="ripple-chip"
  class:active={rippleTimelineMoves}
  title="Ripple edit — shift later clips when moving an earlier one"
  aria-pressed={rippleTimelineMoves}
  onclick={() => setStudioConfig({ rippleTimelineMoves: !rippleTimelineMoves })}
>
  Ripple
</button>

<style>
  .ripple-chip {
    border: 1px solid var(--border-frost);
    background: var(--surface-frost);
    border-radius: var(--control-radius);
    padding: 2px 8px;
    font-size: 9px;
    font-weight: 600;
    color: var(--ink);
    cursor: pointer;
    line-height: 1.4;
    white-space: nowrap;
    flex-shrink: 0;
  }
  .ripple-chip:hover {
    background: var(--hover-accent);
  }
  .ripple-chip.active {
    background: var(--surface-accent-soft);
    border-color: var(--border-accent-medium);
    color: var(--accent);
  }
</style>
