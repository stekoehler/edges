<script lang="ts">
  import type { Snippet } from 'svelte'
  import type { PaneSlotLayout } from './layout/paneSlotLayout'
  import RinksideMenuPanel from './RinksideMenuPanel.svelte'

  interface Props {
    title: string
    paneId: string
    layout: PaneSlotLayout
    scroll?: 'none' | 'vertical'
    children: Snippet
  }

  let { title, paneId, layout, scroll = 'vertical', children }: Props = $props()

  let menuOpen = $state(false)
  let menuTrigger: HTMLButtonElement | undefined = $state()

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
          bind:this={menuTrigger}
          aria-expanded={menuOpen}
          aria-haspopup="menu"
          aria-label="{title} pane options"
          onclick={toggleMenu}
        >
          ⋯
        </button>
        <RinksideMenuPanel open={menuOpen} triggerEl={menuTrigger} onClose={closeMenu}>
          <button
            type="button"
            class="pane-menu-item"
            role="menuitem"
            disabled={!layout.canRemove}
            onclick={removePane}
          >
            Remove pane
          </button>
        </RinksideMenuPanel>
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
  .pane-menu-item {
    width: 100%;
    min-height: var(--rinkside-row-min-height);
    padding: 0 var(--space-4, 16px);
    border: none;
    border-radius: 0;
    background: transparent;
    color: var(--ink);
    font: inherit;
    font-size: var(--rinkside-menu-font-size, 1rem);
    font-weight: 400;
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
