<script lang="ts">
  import {
    formatKeyCode,
    rippleTimelineHeld,
  } from '../../studio/keyboardShortcuts'
  import { studioShortcuts } from '../../preferences/shortcutPrefs'
  import { setStudioConfig, studioConfig } from '../../store'

  let rippleTimelineMoves = $state(false)
  let rippleHeld = $state(false)
  let holdCode = $state('KeyR')

  studioConfig.subscribe((cfg) => {
    rippleTimelineMoves = cfg.rippleTimelineMoves
  })
  rippleTimelineHeld.subscribe((v) => {
    rippleHeld = v
  })
  studioShortcuts.subscribe((s) => {
    holdCode = s.rippleHoldCode
  })

  const active = $derived(rippleTimelineMoves || rippleHeld)
  const holdLabel = $derived(formatKeyCode(holdCode))
</script>

<button
  type="button"
  class="ripple-chip"
  class:active={active}
  class:held={rippleHeld && !rippleTimelineMoves}
  title="Ripple edit — hold {holdLabel} while dragging, or click to keep ripple on"
  aria-pressed={active}
  onclick={() => setStudioConfig({ rippleTimelineMoves: !rippleTimelineMoves })}
>
  Ripple{#if rippleHeld && !rippleTimelineMoves}<span class="hold-tag"> ({holdLabel})</span>{/if}
</button>

<style>
  .ripple-chip {
    border: 1px solid var(--border-frost);
    background: var(--surface-frost);
    border-radius: var(--control-radius);
    padding: 2px 8px;
    font-size: var(--type-caption);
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
  .ripple-chip.held {
    box-shadow: 0 0 0 1px var(--border-accent-subtle);
  }
  .hold-tag {
    font-weight: 500;
    opacity: 0.9;
  }
</style>
