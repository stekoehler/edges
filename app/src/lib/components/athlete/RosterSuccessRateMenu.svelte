<script lang="ts">
  import { fitContextMenuInViewport } from '../../studio/menuPosition'
  import { studioLayoutContext, type StudioLayoutSnapshot } from '../../studio/studioLayoutContext'
  import {
    clampSuccessRateFraction,
    clampSuccessRatePercent,
    formatSuccessRate,
  } from '../../studio/rosterSuccess'
  import {
    closeRosterSuccessMenu,
    rosterSuccessMenu,
    type RosterSuccessMenuState,
  } from '../../studio/rosterSuccessMenu'
  import { setRosterSuccessRate } from '../../store'

  const PRESETS = [50, 65, 75, 85, 95] as const

  let menu = $state<RosterSuccessMenuState | null>(null)
  let pctInput = $state('75')
  let menuEl = $state<HTMLDivElement | undefined>()
  let menuPos = $state({ left: 0, top: 0 })
  let inputEl = $state<HTMLInputElement | undefined>()
  let layoutSnapshot = $state<StudioLayoutSnapshot | null>(null)

  $effect(() => {
    return studioLayoutContext.subscribe((v) => (layoutSnapshot = v))
  })

  rosterSuccessMenu.subscribe((v) => {
    menu = v
    if (v) pctInput = String(Math.round(v.currentRate * 100))
  })

  $effect(() => {
    if (menu && menuEl) {
      menuPos = fitContextMenuInViewport(menu.clientX, menu.clientY, menuEl, layoutSnapshot)
      queueMicrotask(() => inputEl?.focus())
    }
  })

  function close() {
    closeRosterSuccessMenu()
  }

  function applyRate(fraction: number) {
    if (!menu) return
    setRosterSuccessRate(menu.category, menu.code, clampSuccessRateFraction(fraction))
    close()
  }

  function applyPreset(pct: number) {
    applyRate(clampSuccessRatePercent(pct))
  }

  function applyFromInput() {
    const pct = Number(pctInput.replace('%', '').trim())
    if (!Number.isFinite(pct)) return
    applyRate(clampSuccessRatePercent(pct))
  }

  function onInputKeydown(e: KeyboardEvent) {
    if (e.key === 'Enter') {
      e.preventDefault()
      applyFromInput()
    }
    if (e.key === 'Escape') {
      e.preventDefault()
      close()
    }
  }

  function onWindowKeydown(e: KeyboardEvent) {
    if (e.key === 'Escape' && menu) close()
  }
</script>

<svelte:window onclick={close} onkeydown={onWindowKeydown} />

{#if menu}
  <!-- svelte-ignore a11y_no_static_element_interactions -->
  <div
    bind:this={menuEl}
    class="menu overlay-shell material-shell-overlay"
    data-surface="overlay"
    style="left:{menuPos.left}px;top:{menuPos.top}px"
    onclick={(e) => e.stopPropagation()}
    onkeydown={(e) => e.stopPropagation()}
    role="menu"
    tabindex="-1"
  >
    <div class="head">
      <span class="head-label">{menu.code}</span>
      <span class="head-kind">Success rate</span>
    </div>

    <div class="presets">
      {#each PRESETS as pct}
        <button
          type="button"
          class="preset data"
          class:current={Math.round(menu.currentRate * 100) === pct}
          onclick={() => applyPreset(pct)}
        >
          {pct}%
        </button>
      {/each}
    </div>

    <div class="custom">
      <label>
        <span>Custom</span>
        <input
          bind:this={inputEl}
          class="data"
          type="number"
          min="5"
          max="100"
          step="1"
          bind:value={pctInput}
          onkeydown={onInputKeydown}
        />
        <span class="unit">%</span>
      </label>
      <button type="button" class="apply" onclick={applyFromInput}>Apply</button>
    </div>

    <p class="note">Current · {formatSuccessRate(menu.currentRate)}</p>
  </div>
{/if}

<style>
  .menu {
    position: fixed;
    z-index: 300;
    min-width: 188px;
    max-width: 220px;
    padding: 4px;
  }
  .head {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    gap: 8px;
    padding: 6px 8px 6px;
  }
  .head-label {
    font-size: var(--type-md-plus);
    font-weight: 600;
    color: var(--accent-forest);
  }
  .head-kind {
    font-size: var(--type-micro);
    letter-spacing: 0.6px;
    text-transform: uppercase;
    color: var(--edge);
  }
  .presets {
    display: flex;
    flex-wrap: wrap;
    gap: 4px;
    padding: 0 6px 8px;
  }
  .preset {
    flex: 1 1 calc(33% - 4px);
    min-width: 44px;
    padding: 5px 4px;
    font-size: var(--type-sm);
    font-weight: 500;
    border: 1px solid var(--border-frost);
    border-radius: var(--control-radius);
    background: var(--surface-input-overlay);
    color: var(--ink);
    cursor: pointer;
  }
  .preset:hover {
    background: var(--surface-teal-light);
    border-color: var(--border-teal-muted);
  }
  .preset.current {
    background: var(--surface-teal-selected);
    border-color: var(--border-teal-muted);
    color: var(--accent-forest);
  }
  .custom {
    display: flex;
    align-items: flex-end;
    gap: 6px;
    padding: 0 6px 6px;
  }
  .custom label {
    flex: 1;
    min-width: 0;
    display: grid;
    grid-template-columns: 42px minmax(0, 1fr) auto;
    align-items: center;
    gap: 4px;
    font-size: var(--type-caption);
    color: var(--edge);
  }
  .custom input {
    width: 100%;
    min-width: 0;
    max-width: 100%;
    box-sizing: border-box;
    padding: 4px 6px;
    border: 1px solid var(--border-frost);
    background: var(--surface-input-muted);
    border-radius: var(--control-radius);
    font-size: var(--type-md);
    color: var(--ink);
  }
  .unit {
    font-size: var(--type-caption);
    color: var(--edge);
  }
  .apply {
    padding: 5px 8px;
    font-size: var(--type-sm);
    font-weight: 500;
    border: 1px solid var(--border-teal-muted);
    border-radius: var(--control-radius);
    background: var(--surface-teal-chip);
    color: var(--accent-forest);
    cursor: pointer;
    white-space: nowrap;
  }
  .apply:hover {
    background: var(--surface-teal-light);
  }
  .note {
    margin: 0;
    padding: 2px 8px 6px;
    font-size: var(--type-micro);
    color: var(--edge);
  }
</style>
