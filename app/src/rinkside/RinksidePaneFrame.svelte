<script lang="ts">
  import type { Snippet } from 'svelte'
  import type { PaneSlotLayout } from './layout/paneSlotLayout'

  interface Props {
    title: string
    paneId: string
    layout: PaneSlotLayout
    scroll?: 'none' | 'vertical'
    children: Snippet
  }

  let { title, paneId, layout, scroll = 'vertical', children }: Props = $props()

  let menuOpen = $state(false)

  function toggleMenu(event: MouseEvent) {
    event.stopPropagation()
    menuOpen = !menuOpen
  }

  function closeMenu() {
    menuOpen = false
  }

  function removePane() {
    closeMenu()
    layout.onRemove()
  }
</script>

<svelte:window onclick={closeMenu} />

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
      <div class="pane-menu">
        <button
          type="button"
          class="pane-layout-btn pane-layout-btn--menu"
          aria-expanded={menuOpen}
          aria-haspopup="menu"
          aria-label="{title} pane options"
          onclick={toggleMenu}
        >
          ⋯
        </button>
        {#if menuOpen}
          <div class="pane-menu-panel" role="menu" onclick={(e) => e.stopPropagation()}>
            <button
              type="button"
              class="pane-menu-item"
              role="menuitem"
              disabled={!layout.canRemove}
              onclick={removePane}
            >
              Remove pane
            </button>
          </div>
        {/if}
      </div>
    </div>
  </header>
  <div
    class="body material-shell-pane-body rinkside-pane-body"
    class:rinkside-pane-body--scroll={scroll === 'vertical'}
    class:rinkside-pane-body--fixed={scroll === 'none'}
    data-surface="paneBody"
  >
    {@render children()}
  </div>
</section>

<style>
  .pane-menu {
    position: relative;
  }
  .pane-layout-btn--menu {
    font-size: 1.1rem;
    letter-spacing: 0.08em;
  }
  .pane-menu-panel {
    position: absolute;
    right: 0;
    top: calc(100% + 4px);
    z-index: 12;
    min-width: 10rem;
    padding: var(--space-1);
    border-radius: var(--control-radius);
    background: var(--ice-deep, var(--ice));
    border: 1px solid color-mix(in oklab, var(--ink) 14%, transparent);
    box-shadow: 0 8px 20px color-mix(in oklab, var(--ink) 14%, transparent);
  }
  .pane-menu-item {
    width: 100%;
    min-height: var(--rinkside-row-min-height);
    padding: var(--space-2);
    border: none;
    border-radius: calc(var(--control-radius) - 2px);
    background: transparent;
    color: var(--ink);
    font: inherit;
    font-size: var(--type-sm);
    text-align: left;
    cursor: pointer;
    touch-action: manipulation;
  }
  .pane-menu-item:disabled {
    opacity: 0.4;
    cursor: default;
  }
  .pane-menu-item:not(:disabled):hover,
  .pane-menu-item:not(:disabled):focus-visible {
    background: color-mix(in oklab, var(--accent) 10%, transparent);
  }
</style>
