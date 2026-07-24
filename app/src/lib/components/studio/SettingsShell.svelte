<script lang="ts">
  import { focusFirstIn, focusTrap } from '../../studio/focusTrapAction'
  import {
    closeSettings,
    setSettingsTab,
    settingsOpen,
    settingsTab,
    SETTINGS_TABS,
    settingsTabDef,
    type SettingsTabId,
  } from '../../studio/settingsShell'

  let open = $state(false)
  let activeTab = $state<SettingsTabId>('appearance')
  let shellEl: HTMLDivElement | undefined = $state()

  settingsOpen.subscribe((v) => {
    open = v
  })
  settingsTab.subscribe((v) => {
    activeTab = v
  })

  $effect(() => {
    if (!open || !shellEl) return
    const id = requestAnimationFrame(() => focusFirstIn(shellEl!))
    return () => cancelAnimationFrame(id)
  })

  function onBackdropClick() {
    closeSettings()
  }

  function onKeydown(e: KeyboardEvent) {
    if (e.key === 'Escape') {
      e.stopPropagation()
      closeSettings()
    }
  }

  function selectTab(id: SettingsTabId) {
    setSettingsTab(id)
  }

  const active = $derived(settingsTabDef(activeTab))
</script>

{#if open}
  <!-- svelte-ignore a11y_click_events_have_key_events a11y_no_static_element_interactions -->
  <div class="backdrop" onclick={onBackdropClick} role="presentation"></div>
  <div
    bind:this={shellEl}
    class="shell overlay-shell material-shell-overlay"
    data-surface="overlay"
    role="dialog"
    aria-modal="true"
    aria-label="Settings"
    use:focusTrap
    onkeydown={onKeydown}
  >
    <header class="shell-header">
      <h2>Settings</h2>
      <button type="button" class="close-btn" onclick={() => closeSettings()}>Done</button>
    </header>

    <div class="shell-body">
      <nav class="nav" aria-label="Settings sections">
        {#each SETTINGS_TABS as tab (tab.id)}
          <button
            type="button"
            class="nav-item"
            class:active={activeTab === tab.id}
            aria-current={activeTab === tab.id ? 'page' : undefined}
            onclick={() => selectTab(tab.id)}
          >
            {tab.label}
          </button>
        {/each}
      </nav>

      <section class="detail" aria-labelledby="settings-detail-title">
        <h3 id="settings-detail-title">{active.label}</h3>
        <p class="detail-lead">{active.description}</p>
        <p class="placeholder">
          Controls for this section ship in a later work-package. The shell, navigation, and tab
          registry are in place so settings can accrete without another layout pass.
        </p>
      </section>
    </div>
  </div>
{/if}

<style>
  .backdrop {
    position: fixed;
    inset: 0;
    background: var(--material-overlay-scrim, rgba(0, 0, 0, 0.28));
    z-index: 1300;
  }
  .shell {
    position: fixed;
    inset: 20px;
    z-index: 1301;
    display: flex;
    flex-direction: column;
    min-height: 0;
    border-radius: var(--material-overlay-radius, 14px);
    overflow: hidden;
  }
  .shell-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: 12px 16px;
    border-bottom: 1px solid var(--border-frost-chip);
    flex-shrink: 0;
  }
  .shell-header h2 {
    margin: 0;
    font-size: 13px;
    font-weight: 600;
    letter-spacing: 0.02em;
  }
  .close-btn {
    padding: 5px 12px;
    font-size: 11px;
    border-radius: var(--control-radius);
    border: 1px solid var(--border-frost);
    background: var(--surface-pane-muted);
    color: var(--ink);
    cursor: pointer;
  }
  .close-btn:hover {
    background: var(--surface-glass-faint);
  }
  .shell-body {
    flex: 1;
    min-height: 0;
    display: grid;
    grid-template-columns: minmax(160px, 200px) 1fr;
  }
  .nav {
    display: flex;
    flex-direction: column;
    gap: 2px;
    padding: 10px 8px;
    border-right: 1px solid var(--border-frost-chip);
    overflow-y: auto;
    min-height: 0;
  }
  .nav-item {
    text-align: left;
    padding: 7px 10px;
    border: none;
    border-radius: var(--control-radius);
    background: transparent;
    color: var(--edge);
    font-size: 11px;
    cursor: pointer;
  }
  .nav-item:hover {
    background: var(--surface-glass-faint);
    color: var(--ink);
  }
  .nav-item.active {
    background: var(--surface-pane-muted);
    color: var(--ink);
    font-weight: 500;
  }
  .detail {
    padding: 16px 20px;
    overflow-y: auto;
    min-height: 0;
    min-width: 0;
  }
  .detail h3 {
    margin: 0 0 8px;
    font-size: 15px;
    font-weight: 600;
    color: var(--ink);
  }
  .detail-lead {
    margin: 0 0 12px;
    font-size: 11px;
    line-height: 1.45;
    color: var(--edge);
    max-width: 52ch;
  }
  .placeholder {
    margin: 0;
    padding: 10px 12px;
    font-size: 10px;
    line-height: 1.45;
    color: var(--edge);
    background: var(--surface-glass-faint);
    border: 1px dashed var(--border-frost);
    border-radius: var(--control-radius);
    max-width: 52ch;
  }
  @media (max-width: 720px) {
    .shell {
      inset: 12px;
    }
    .shell-body {
      grid-template-columns: 1fr;
      grid-template-rows: auto 1fr;
    }
    .nav {
      flex-direction: row;
      flex-wrap: wrap;
      border-right: none;
      border-bottom: 1px solid var(--border-frost-chip);
    }
  }
</style>
