<script lang="ts">
  import HelpWhatIsEdges from '../help/HelpWhatIsEdges.svelte'
  import HelpSendProgram from '../help/HelpSendProgram.svelte'
  import HelpPrivacyLicensing from '../help/HelpPrivacyLicensing.svelte'
  import { focusFirstIn, focusTrap } from '../../studio/focusTrapAction'
  import { SETTINGS_SHELL_BLUR_MIN_PX } from '../../theme/material'
  import { closeHelp, setHelpTab, helpOpen, helpTab, HELP_TABS, helpTabDef, type HelpTabId } from '../../studio/helpShell'

  let open = $state(false)
  let activeTab = $state<HelpTabId>('what-is-edges')
  let shellEl: HTMLDivElement | undefined = $state()

  helpOpen.subscribe((v) => {
    open = v
  })
  helpTab.subscribe((v) => {
    activeTab = v
  })

  $effect(() => {
    if (!open || !shellEl) return
    const id = requestAnimationFrame(() => focusFirstIn(shellEl!))
    return () => cancelAnimationFrame(id)
  })

  function onBackdropClick() {
    closeHelp()
  }

  function onKeydown(e: KeyboardEvent) {
    if (e.key === 'Escape') {
      e.stopPropagation()
      closeHelp()
    }
  }

  function selectTab(id: HelpTabId) {
    setHelpTab(id)
  }

  const active = $derived(helpTabDef(activeTab))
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
      aria-label="Help"
      tabindex="-1"
      use:focusTrap
      onkeydown={onKeydown}
    >
      <header class="shell-header">
        <h2 id="help-detail-title">{active.label}</h2>
        <button type="button" class="close-btn" onclick={() => closeHelp()}>Done</button>
      </header>

      <div class="shell-body">
        <nav class="nav" aria-label="Help sections">
          {#each HELP_TABS as tab (tab.id)}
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
          <p class="nav-contact">
            Questions or found a bug?<br />
            <a href="mailto:hello.edges.studio@gmail.com">hello.edges.studio@gmail.com</a>
          </p>
        </nav>

        <section class="detail" aria-labelledby="help-detail-title">
          <div class="detail-scroll">
            {#if activeTab === 'what-is-edges'}
              <HelpWhatIsEdges onNavigate={selectTab} />
            {:else if activeTab === 'send-a-program'}
              <HelpSendProgram onNavigate={selectTab} />
            {:else if activeTab === 'privacy-and-licensing'}
              <HelpPrivacyLicensing onNavigate={selectTab} />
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
    width: min(760px, 100%);
    height: min(80vh, 760px);
    max-height: min(80vh, 760px);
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
    grid-template-columns: minmax(170px, 190px) 1fr;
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
  .nav-contact {
    margin: auto 0 4px;
    padding: 8px 10px 0;
    border-top: 1px solid var(--border-frost-chip);
    font-size: var(--type-caption);
    line-height: 1.5;
    color: var(--edge);
  }
  .nav-contact a {
    color: var(--accent-teal);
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
    padding: 14px 22px 18px;
    overflow: hidden;
  }
  .detail-scroll {
    flex: 1;
    min-height: 0;
    max-width: 60ch;
    overflow-x: hidden;
    overflow-y: auto;
    min-width: 0;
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
    .nav-contact {
      margin: 4px 0 0;
      flex-basis: 100%;
      border-top: none;
      padding-top: 0;
    }
  }
</style>
