<script lang="ts">
  import type { Snippet } from 'svelte'
  import type { PaneSlotLayout } from './layout/paneSlotLayout'

  interface Props {
    title: string
    paneId: string
    layout: PaneSlotLayout
    children: Snippet
  }

  let { title, paneId, layout, children }: Props = $props()
</script>

<section class="rinkside-pane pane" data-pane={paneId} aria-labelledby={`rinkside-pane-${paneId}`}>
  <header class="header material-shell-pane-header" data-surface="paneHeader">
    <span class="title" id={`rinkside-pane-${paneId}`}>{title}</span>
    <div class="header-layout-actions" role="group" aria-label={`${title} pane layout`}>
      <button
        type="button"
        class="pane-layout-btn"
        disabled={layout.slotIndex === 0}
        onclick={layout.onMoveUp}
        aria-label="Move {title} up"
      >
        ↑
      </button>
      <button
        type="button"
        class="pane-layout-btn"
        disabled={layout.slotIndex >= layout.slotCount - 1}
        onclick={layout.onMoveDown}
        aria-label="Move {title} down"
      >
        ↓
      </button>
      <button
        type="button"
        class="pane-layout-btn pane-layout-btn--remove"
        disabled={!layout.canRemove}
        onclick={layout.onRemove}
        aria-label="Remove {title} pane"
      >
        ×
      </button>
    </div>
  </header>
  <div class="body material-shell-pane-body rinkside-pane-body" data-surface="paneBody">
    {@render children()}
  </div>
</section>
