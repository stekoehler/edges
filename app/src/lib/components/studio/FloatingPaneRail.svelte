<script lang="ts">
  import type { PaneId } from '../../studio/layout'
  import type { DockLayoutState } from '../../studio/dockLayout'
  import {
    floatRailRect,
    FLOAT_PANE_RAIL_ICONS,
    FLOAT_PANE_RAIL_LABELS,
    minimizedPaneRailOrder,
  } from '../../studio/floatPaneRail'

  interface Props {
    dockState: DockLayoutState
    onExpand: (id: PaneId) => void
  }

  let { dockState, onExpand }: Props = $props()

  const order = $derived(minimizedPaneRailOrder(dockState))
</script>

{#if order.length > 0}
<div class="floating-pane-rail" aria-label="Collapsed panes">
  {#each order as id, slot (id)}
    {@const rect = floatRailRect(slot)}
    <button
      type="button"
      class="rail-icon material-shell-pane-header"
      style="left:{rect.x}px;top:{rect.y}px;width:{rect.w}px;height:{rect.h}px"
      title="Expand {FLOAT_PANE_RAIL_LABELS[id]}"
      aria-label="Expand {FLOAT_PANE_RAIL_LABELS[id]} pane"
      onclick={() => onExpand(id)}
    >
      <span class="glyph" aria-hidden="true">{FLOAT_PANE_RAIL_ICONS[id]}</span>
    </button>
  {/each}
</div>
{/if}

<style>
  .floating-pane-rail {
    position: absolute;
    inset: 0;
    pointer-events: none;
    z-index: 120;
  }
  .rail-icon {
    position: absolute;
    pointer-events: auto;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 0;
    border: 1px solid var(--material-pane-border);
    border-top-color: var(--material-pane-highlight);
    border-radius: var(--material-pane-radius);
    background: var(--material-pane-bg);
    backdrop-filter: var(
      --material-pane-backdrop,
      blur(var(--material-pane-blur)) saturate(var(--material-pane-saturation))
    );
    -webkit-backdrop-filter: var(
      --material-pane-backdrop,
      blur(var(--material-pane-blur)) saturate(var(--material-pane-saturation))
    );
    box-shadow: var(--shadow-ink-pane);
    color: var(--edge);
    cursor: pointer;
    transition:
      box-shadow 0.15s ease,
      transform 0.15s ease;
  }
  .rail-icon:hover {
    transform: translateY(-1px);
    box-shadow: var(--shadow-ink-pane-lift);
  }
  .rail-icon:active {
    transform: translateY(0);
  }
  .glyph {
    font-size: 11px;
    font-weight: 600;
    letter-spacing: 0.6px;
    line-height: 1;
    text-transform: uppercase;
  }
</style>
