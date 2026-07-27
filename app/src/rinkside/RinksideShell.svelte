<script lang="ts">
  import {
    alignSlotWeights,
    availablePanesToAdd,
    defaultSlotWeights,
    loadRinksideLayoutPrefs,
    paneLabel,
    saveRinksideLayoutPrefs,
    type RinksidePaneId,
  } from './layout/rinksideLayoutPrefs'
  import { applyPaneResize } from './layout/paneSlotResize'
  import type { PaneSlotLayout } from './layout/paneSlotLayout'
  import MapPane from './panes/MapPane.svelte'
  import NotesPane from './panes/NotesPane.svelte'
  import SequencePane from './panes/SequencePane.svelte'
  import type { RinksideProjectionSnapshot } from './projection'
  import RinksideTransportStub from './RinksideTransportStub.svelte'

  interface Props {
    snapshot: RinksideProjectionSnapshot
    loadBusy?: boolean
    loadError?: string | null
    showAppearanceBanner?: boolean
    onOpenSample?: () => void
    onOpenFileClick?: () => void
    onImportAppearanceClick?: () => void
    onDismissAppearanceBanner?: () => void
    onFileSelected?: (event: Event) => void
    onAppearanceFileSelected?: (event: Event) => void
  }

  let {
    snapshot,
    loadBusy = false,
    loadError = null,
    showAppearanceBanner = false,
    onOpenSample,
    onOpenFileClick,
    onImportAppearanceClick,
    onDismissAppearanceBanner,
    onFileSelected,
    onAppearanceFileSelected,
  }: Props = $props()

  const initialLayout = loadRinksideLayoutPrefs()
  let slots = $state<RinksidePaneId[]>(initialLayout.slots)
  let slotWeights = $state<number[]>(initialLayout.slotWeights)
  let menuOpen = $state(false)
  let addPaneOpen = $state(false)
  let fileInput: HTMLInputElement | undefined = $state()
  let appearanceInput: HTMLInputElement | undefined = $state()
  let menuRoot: HTMLDivElement | undefined = $state()
  let addMenuRoot: HTMLDivElement | undefined = $state()
  let slotsStack: HTMLDivElement | undefined = $state()

  const addable = $derived(availablePanesToAdd(slots))

  const programLine = $derived(
    !snapshot.doc
      ? 'No program loaded'
      : [
          snapshot.title || 'Untitled program',
          `${snapshot.eventCount} elements`,
          snapshot.playbackNowLabel || null,
        ]
          .filter(Boolean)
          .join(' · '),
  )

  function persist(nextSlots: RinksidePaneId[], nextWeights?: number[]) {
    slots = nextSlots
    slotWeights = alignSlotWeights(nextSlots, nextWeights ?? slotWeights)
    saveRinksideLayoutPrefs({ slots: nextSlots, slotWeights })
  }

  function removePane(id: RinksidePaneId) {
    if (slots.length <= 1) return
    const index = slots.indexOf(id)
    const nextSlots = slots.filter((s) => s !== id)
    const nextWeights = slotWeights.filter((_, weightIndex) => weightIndex !== index)
    persist(nextSlots, nextWeights)
  }

  function addPane(id: RinksidePaneId) {
    if (slots.length >= 3 || slots.includes(id)) return
    const nextSlots = [...slots, id]
    const nextWeights = [...slotWeights, defaultSlotWeights(nextSlots).at(-1) ?? 1]
    persist(nextSlots, nextWeights)
  }

  function addPaneAndClose(id: RinksidePaneId) {
    addPane(id)
    closeAddPaneMenu()
  }

  function movePane(index: number, delta: number) {
    const nextSlots = [...slots]
    const nextWeights = [...slotWeights]
    const target = index + delta
    if (target < 0 || target >= nextSlots.length) return
    const [item] = nextSlots.splice(index, 1)
    const [weight] = nextWeights.splice(index, 1)
    nextSlots.splice(target, 0, item)
    nextWeights.splice(target, 0, weight)
    persist(nextSlots, nextWeights)
  }

  function startSplitDrag(boundaryIndex: number, event: PointerEvent) {
    const stack = slotsStack
    if (!stack) return
    event.preventDefault()
    const target = event.currentTarget as HTMLDivElement
    target.setPointerCapture(event.pointerId)
    const startY = event.clientY
    const startWeights = [...slotWeights]
    const stackHeight = stack.getBoundingClientRect().height

    function onMove(moveEvent: PointerEvent) {
      const delta = moveEvent.clientY - startY
      slotWeights = applyPaneResize(startWeights, boundaryIndex, delta, stackHeight)
    }

    function onEnd() {
      target.releasePointerCapture(event.pointerId)
      target.removeEventListener('pointermove', onMove)
      target.removeEventListener('pointerup', onEnd)
      target.removeEventListener('pointercancel', onEnd)
      saveRinksideLayoutPrefs({ slots, slotWeights })
    }

    target.addEventListener('pointermove', onMove)
    target.addEventListener('pointerup', onEnd)
    target.addEventListener('pointercancel', onEnd)
  }

  function layoutFor(index: number, paneId: RinksidePaneId): PaneSlotLayout {
    return {
      slotIndex: index,
      slotCount: slots.length,
      canRemove: slots.length > 1,
      onMoveUp: () => movePane(index, -1),
      onMoveDown: () => movePane(index, 1),
      onRemove: () => removePane(paneId),
    }
  }

  function slotClass(id: RinksidePaneId): string {
    return `rinkside-slot rinkside-slot--${id}`
  }

  function openProgramFile() {
    fileInput?.click()
    onOpenFileClick?.()
  }

  function openAppearanceFile() {
    onImportAppearanceClick?.()
    appearanceInput?.click()
  }

  function toggleMenu(event: MouseEvent) {
    event.stopPropagation()
    menuOpen = !menuOpen
    if (menuOpen) addPaneOpen = false
  }

  function toggleAddPaneMenu(event: MouseEvent) {
    event.stopPropagation()
    addPaneOpen = !addPaneOpen
    if (addPaneOpen) menuOpen = false
  }

  function closeMenu() {
    menuOpen = false
  }

  function closeAddPaneMenu() {
    addPaneOpen = false
  }

  function onWindowClick(event: MouseEvent) {
    if (menuOpen && menuRoot && !menuRoot.contains(event.target as Node)) menuOpen = false
    if (addPaneOpen && addMenuRoot && !addMenuRoot.contains(event.target as Node)) {
      addPaneOpen = false
    }
  }

  async function runSample() {
    closeMenu()
    onOpenSample?.()
  }
</script>

<svelte:window onclick={onWindowClick} />

<div class="rinkside-device-shell">
  <div class="rinkside-app">
    <header class="rinkside-header material-shell-chrome" data-surface="chrome">
      <div class="rinkside-title-block">
        <div class="rinkside-brand" aria-hidden="true">
          <span class="brand-mark">EDGES</span>
          <span class="brand-divider">·</span>
          <span class="brand-surface">Rinkside</span>
        </div>
        <p class="rinkside-program-line data" title={programLine}>{programLine}</p>
      </div>
      <div class="rinkside-header-tools">
        {#if addable.length}
          <div class="rinkside-menu" bind:this={addMenuRoot}>
            <button
              type="button"
              class="rinkside-btn rinkside-btn--icon rinkside-btn--add"
              aria-expanded={addPaneOpen}
              aria-haspopup="menu"
              aria-label="Add pane"
              onclick={toggleAddPaneMenu}
            >
              +
            </button>
            {#if addPaneOpen}
              <!-- svelte-ignore a11y_no_static_element_interactions a11y_click_events_have_key_events -->
              <div class="rinkside-menu-panel" role="menu" onclick={(e) => e.stopPropagation()}>
                {#each addable as id (id)}
                  <button
                    type="button"
                    class="rinkside-btn"
                    role="menuitem"
                    onclick={() => addPaneAndClose(id)}
                  >
                    {paneLabel(id)}
                  </button>
                {/each}
              </div>
            {/if}
          </div>
        {/if}
        <div class="rinkside-menu" bind:this={menuRoot}>
          <button
            type="button"
            class="rinkside-btn rinkside-btn--icon"
            aria-expanded={menuOpen}
            aria-label="Program and settings menu"
            onclick={toggleMenu}
          >
            ⋯
          </button>
          {#if menuOpen}
            <!-- svelte-ignore a11y_no_static_element_interactions a11y_click_events_have_key_events -->
            <div class="rinkside-menu-panel" role="menu" onclick={(e) => e.stopPropagation()}>
              <button type="button" class="rinkside-btn" disabled={loadBusy} role="menuitem" onclick={runSample}>
                Open sample
              </button>
              <button type="button" class="rinkside-btn" disabled={loadBusy} role="menuitem" onclick={() => { closeMenu(); openProgramFile() }}>
                Open file…
              </button>
              <button type="button" class="rinkside-btn" disabled={loadBusy} role="menuitem" onclick={() => { closeMenu(); openAppearanceFile() }}>
                Import theme…
              </button>
            </div>
          {/if}
        </div>
      </div>
    </header>

    {#if showAppearanceBanner}
      <div class="rinkside-banner" role="status">
        <p>Import coach settings from Studio to match your desk appearance.</p>
        <button type="button" class="rinkside-btn" onclick={openAppearanceFile}>Import…</button>
        <button type="button" class="rinkside-btn rinkside-btn--icon" onclick={() => onDismissAppearanceBanner?.()} aria-label="Dismiss">
          ×
        </button>
      </div>
    {/if}

    {#if loadError}
      <p class="load-error" role="alert">{loadError}</p>
    {/if}

    <div class="rinkside-slots-wrap" bind:this={slotsStack}>
      <main class="rinkside-slots" aria-label="Program panes" data-slot-count={slots.length}>
        {#each slots as paneId, index (paneId)}
          {@const layout = layoutFor(index, paneId)}
          <div class={slotClass(paneId)} style:flex="{slotWeights[index]} 1 0">
            {#if paneId === 'sequence'}
              <SequencePane {snapshot} {layout} />
            {:else if paneId === 'map'}
              <MapPane {snapshot} {layout} />
            {:else if paneId === 'notes'}
              <NotesPane {snapshot} {layout} />
            {/if}
          </div>
          {#if index < slots.length - 1}
            <div
              class="pane-splitter"
              role="separator"
              aria-orientation="horizontal"
              aria-label="Resize panes"
              onpointerdown={(event) => startSplitDrag(index, event)}
            ></div>
          {/if}
        {/each}
      </main>
    </div>

    <div class="rinkside-transport-wrap">
      <RinksideTransportStub {snapshot} />
    </div>

    <input
      bind:this={fileInput}
      type="file"
      accept=".edges,application/zip"
      hidden
      aria-label="Choose program file"
      onchange={onFileSelected}
    />
    <input
      bind:this={appearanceInput}
      type="file"
      accept=".json,.edges-settings,application/json"
      hidden
      aria-label="Choose coach settings or appearance file"
      onchange={onAppearanceFileSelected}
    />
  </div>
</div>

<style>
  .rinkside-menu {
    position: relative;
    z-index: 40;
  }
  .load-error {
    flex-shrink: 0;
    margin: 0 var(--space-2) var(--space-2);
    padding: var(--space-2) var(--space-3);
    border-radius: var(--control-radius);
    background: color-mix(in oklab, var(--ember, #e65300) 12%, var(--ice));
    color: var(--ink);
    font-size: var(--type-sm);
  }
</style>
