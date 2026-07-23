<script lang="ts">
  import { fitMenuInViewport } from '../../studio/menuPosition'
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

  rosterSuccessMenu.subscribe((v) => {
    menu = v
    if (v) pctInput = String(Math.round(v.currentRate * 100))
  })

  $effect(() => {
    if (menu && menuEl) {
      menuPos = fitMenuInViewport(menu.clientX, menu.clientY, menuEl)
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
    class="menu"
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
    border-radius: 8px;
    background: var(--surface-popover-strong);
    backdrop-filter: blur(var(--glass-blur)) saturate(var(--glass-saturation));
    -webkit-backdrop-filter: blur(var(--glass-blur)) saturate(var(--glass-saturation));
    border: 1px solid var(--border-frost);
    box-shadow: 0 12px 32px var(--surface-ink-muted);
  }
  .head {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    gap: 8px;
    padding: 6px 8px 6px;
  }
  .head-label {
    font-size: 12px;
    font-weight: 600;
    color: var(--accent-forest);
  }
  .head-kind {
    font-size: 8px;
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
    font-size: 10px;
    font-weight: 500;
    border: 1px solid var(--border-frost);
    border-radius: var(--control-radius);
    background: var(--surface-input-overlay);
    color: var(--ink);
    cursor: pointer;
  }
  .preset:hover {
    background: rgba(var(--teal-rgb), 0.12);
    border-color: rgba(var(--teal-rgb), 0.45);
  }
  .preset.current {
    background: var(--surface-teal-selected);
    border-color: rgba(var(--forest-rgb), 0.55);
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
    font-size: 9px;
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
    font-size: 11px;
    color: var(--ink);
  }
  .unit {
    font-size: 9px;
    color: var(--edge);
  }
  .apply {
    padding: 5px 8px;
    font-size: 10px;
    font-weight: 500;
    border: 1px solid rgba(var(--forest-rgb), 0.45);
    border-radius: var(--control-radius);
    background: var(--surface-teal-chip);
    color: var(--accent-forest);
    cursor: pointer;
    white-space: nowrap;
  }
  .apply:hover {
    background: rgba(var(--teal-rgb), 0.22);
  }
  .note {
    margin: 0;
    padding: 2px 8px 6px;
    font-size: 8px;
    color: var(--edge);
  }
</style>
