<script lang="ts">
  import SettingsAccessibilityPanel from '../settings/SettingsAccessibilityPanel.svelte'
  import SettingsAppearancePanel from '../settings/SettingsAppearancePanel.svelte'
  import SettingsCompliancePanel from '../settings/SettingsCompliancePanel.svelte'
  import SettingsDataPanel from '../settings/SettingsDataPanel.svelte'
  import SettingsGlyphsPanel from '../settings/SettingsGlyphsPanel.svelte'
  import SettingsLayoutPanel from '../settings/SettingsLayoutPanel.svelte'
  import SettingsPersonalizationPanel from '../settings/SettingsPersonalizationPanel.svelte'
  import SettingsStudioPanel from '../settings/SettingsStudioPanel.svelte'
  import SettingsTimelinePanel from '../settings/SettingsTimelinePanel.svelte'
  import { focusFirstIn, focusTrap } from '../../studio/focusTrapAction'
  import { SETTINGS_SHELL_BLUR_MIN_PX } from '../../theme/material'
  import {
    closeSettings,
    setSettingsTab,
    settingsOpen,
    settingsTab,
    SETTINGS_TABS,
    settingsTabDef,
    type SettingsTabId,
  } from '../../studio/settingsShell'
  import '../settings/settingsForm.css'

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
  <div class="settings-stage" style:--settings-shell-blur-min="{SETTINGS_SHELL_BLUR_MIN_PX}px">
    <!-- svelte-ignore a11y_click_events_have_key_events a11y_no_static_element_interactions -->
    <div class="backdrop" onclick={onBackdropClick} role="presentation"></div>
    <div
      bind:this={shellEl}
      class="shell settings-shell overlay-shell material-shell-overlay"
      data-surface="overlay"
      role="dialog"
      aria-modal="true"
      aria-label="Settings"
      tabindex="-1"
      use:focusTrap
      onkeydown={onKeydown}
    >
      <header class="shell-header">
        <h2 id="settings-detail-title">{active.label}</h2>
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
          {#if active.showDescription}
            <p class="detail-lead">{active.description}</p>
          {/if}
          <div class="detail-scroll settings-content--{active.contentWidth}">
            {#if activeTab === 'personalization'}
              <SettingsPersonalizationPanel />
            {:else if activeTab === 'timeline'}
              <SettingsTimelinePanel />
            {:else if activeTab === 'studio'}
              <SettingsStudioPanel />
            {:else if activeTab === 'layout'}
              <SettingsLayoutPanel />
            {:else if activeTab === 'appearance'}
              <SettingsAppearancePanel />
            {:else if activeTab === 'accessibility'}
              <SettingsAccessibilityPanel />
            {:else if activeTab === 'glyphs'}
              <SettingsGlyphsPanel />
            {:else if activeTab === 'data'}
              <SettingsDataPanel />
            {:else if activeTab === 'compliance'}
              <SettingsCompliancePanel />
            {/if}
          </div>
        </section>
      </div>
    </div>
  </div>
{/if}

<style>
  .settings-stage {
    position: fixed;
    inset: 0;
    z-index: 1300;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 24px;
    pointer-events: none;
  }
  .backdrop {
    position: absolute;
    inset: 0;
    background: var(--material-overlay-scrim, rgba(0, 0, 0, 0.34));
    pointer-events: auto;
  }
  .shell {
    position: relative;
    z-index: 1;
    pointer-events: auto;
    display: flex;
    flex-direction: column;
    width: min(920px, 100%);
    height: min(85vh, 880px);
    max-height: min(85vh, 880px);
    --settings-label-col: 10.5rem;
    --settings-control-col: 7.5rem;
    border-radius: var(--material-pane-radius, var(--material-overlay-radius, 14px));
    overflow: hidden;
    box-shadow: var(--shadow-ink);
    backdrop-filter: blur(max(var(--settings-shell-blur-min), var(--material-overlay-blur)))
      saturate(var(--material-overlay-saturation));
    -webkit-backdrop-filter: blur(max(var(--settings-shell-blur-min), var(--material-overlay-blur)))
      saturate(var(--material-overlay-saturation));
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
    font-size: var(--type-lg);
    font-weight: 600;
    letter-spacing: 0.01em;
  }
  .close-btn {
    padding: 5px 12px;
    font-size: var(--type-md);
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
    grid-template-columns: minmax(200px, 220px) 1fr;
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
    font-size: var(--type-md);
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
    display: flex;
    flex-direction: column;
    flex: 1;
    min-height: 0;
    min-width: 0;
    padding: 14px 20px 18px;
    overflow: hidden;
  }
  .detail-lead {
    margin: 0 0 12px;
    font-size: var(--type-md);
    line-height: 1.45;
    color: var(--edge);
    max-width: 56ch;
    flex-shrink: 0;
  }
  .detail-scroll {
    flex: 1;
    min-height: 0;
    overflow-x: hidden;
    overflow-y: auto;
    min-width: 0;
  }
  .detail-scroll.settings-content--narrow {
    max-width: 480px;
  }
  .detail-scroll.settings-content--medium {
    max-width: 560px;
  }
  .detail-scroll.settings-content--wide {
    max-width: none;
    min-width: min(100%, 36rem);
    display: flex;
    flex-direction: column;
    padding-top: 4px;
    box-sizing: border-box;
  }

  .detail-scroll.settings-content--wide > :global(.settings-form) {
    flex: 1;
    min-height: 0;
    display: flex;
    flex-direction: column;
  }
  @media (max-width: 720px) {
    .settings-stage {
      padding: 12px;
    }
    .shell {
      width: 100%;
      height: min(92vh, 900px);
      max-height: min(92vh, 900px);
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
