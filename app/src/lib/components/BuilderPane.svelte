<script lang="ts">
  import ElementBuilder from './design/ElementBuilder.svelte'
  import PcsTab from './design/PcsTab.svelte'
  import {
    encodePlacementPayload,
    PLACEMENT_MIME,
    type BuilderMode,
  } from '../studio/placement'
  import { beginPlacementGhost, placementGhost, setBuilderPreview } from '../store'

  interface Props {
    selected?: string | null
  }

  let { selected = null }: Props = $props()

  type Tab = 'jump' | 'spin' | 'step' | 'pcs'
  let tab = $state<Tab>('jump')
  let statusMsg = $state('')
  let previewCode = $state('')
  let armed = $state(false)
  let dragStarted = $state(false)

  placementGhost.subscribe((v) => {
    armed = !!v
  })

  $effect(() => {
    if (tab === 'pcs') {
      previewCode = ''
      setBuilderPreview(null)
    }
  })

  function onBuilt(detail: { code: string }) {
    statusMsg = detail.code ? `Built ${detail.code}` : ''
    setTimeout(() => {
      statusMsg = ''
    }, 2200)
  }

  function onPreview(code: string) {
    previewCode = code
    if (tab !== 'pcs' && code) {
      setBuilderPreview({ code, mode: tab as BuilderMode })
    } else if (tab !== 'pcs') {
      setBuilderPreview(null)
    }
  }

  function onDragStart(e: DragEvent) {
    if (!previewCode || tab === 'pcs') return
    dragStarted = true
    const payload = { code: previewCode, mode: tab as BuilderMode }
    e.dataTransfer?.setData(PLACEMENT_MIME, encodePlacementPayload(payload))
    e.dataTransfer!.effectAllowed = 'copy'
  }

  function onDragEnd() {
    setTimeout(() => {
      dragStarted = false
    }, 0)
  }

  function armFromBar() {
    if (dragStarted || !previewCode || tab === 'pcs') return
    beginPlacementGhost({ code: previewCode, mode: tab as BuilderMode })
  }
</script>

<div class="builder-pane pane-fill">
  <div class="bar">
    <div class="tabs">
      <button type="button" class:active={tab === 'jump'} onclick={() => (tab = 'jump')}>Jumps</button>
      <button type="button" class:active={tab === 'spin'} onclick={() => (tab = 'spin')}>Spins</button>
      <button type="button" class:active={tab === 'step'} onclick={() => (tab = 'step')}>Steps</button>
      <span class="tab-sep" aria-hidden="true"></span>
      <button type="button" class:active={tab === 'pcs'} onclick={() => (tab = 'pcs')}>PCS</button>
    </div>
    {#if tab !== 'pcs'}
      <!-- svelte-ignore a11y_no_static_element_interactions -->
      <div
        class="preview data"
        class:empty={!previewCode}
        class:armed={armed}
        class:draggable={!!previewCode}
        draggable={!!previewCode}
        title={previewCode ? 'Drag onto the rink, or click Place on ice' : ''}
        ondragstart={onDragStart}
        ondragend={onDragEnd}
        onclick={armFromBar}
        onkeydown={(e) => e.key === 'Enter' && armFromBar()}
        role="button"
        tabindex={previewCode ? 0 : -1}
      >
        {previewCode || '—'}
      </div>
    {/if}
    {#if statusMsg}
      <span class="status data">{statusMsg}</span>
    {/if}
  </div>

  {#if tab === 'pcs'}
    <PcsTab compact />
  {:else}
    <ElementBuilder
      {selected}
      mode={tab}
      horizontal
      showModeTabs={false}
      onBuilt={onBuilt}
      onPreview={onPreview}
    />
  {/if}
</div>

<style>
  .builder-pane {
    overflow: hidden;
    display: flex;
    flex-direction: column;
  }
  .bar {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 4px 10px;
    flex: 0 0 auto;
    border-bottom: 1px solid rgba(185, 215, 234, 0.35);
    min-height: 30px;
  }
  .tabs {
    display: flex;
    align-items: center;
    gap: 4px;
    flex: 0 0 auto;
  }
  .tabs button {
    padding: 5px 10px;
    font-size: 9px;
    font-weight: 500;
    letter-spacing: 0.8px;
    text-transform: uppercase;
    color: var(--edge);
    background: transparent;
    border: 1px solid transparent;
    border-radius: 4px;
    cursor: pointer;
  }
  .tabs button.active {
    color: var(--ink);
    border-color: rgba(185, 215, 234, 0.55);
    background: rgba(255, 255, 255, 0.35);
  }
  .tab-sep {
    width: 1px;
    height: 18px;
    background: rgba(185, 215, 234, 0.45);
    margin: 0 4px;
  }
  .preview {
    flex: 1;
    font-size: 16px;
    font-weight: 500;
    min-width: 48px;
    text-align: right;
    color: var(--ink);
    padding: 4px 8px;
    border-radius: 4px;
    border: 1px solid transparent;
    user-select: none;
  }
  .preview.draggable {
    cursor: grab;
    border-color: rgba(185, 215, 234, 0.45);
    background: rgba(255, 255, 255, 0.28);
  }
  .preview.draggable:active {
    cursor: grabbing;
  }
  .preview.armed {
    border-color: var(--accent);
    background: rgba(118, 159, 205, 0.18);
    box-shadow: 0 0 0 2px rgba(118, 159, 205, 0.2);
  }
  .preview.empty {
    color: var(--edge);
    font-size: 14px;
  }
  .status {
    font-size: 9px;
    color: var(--accent);
    white-space: nowrap;
    flex: 0 0 auto;
  }
</style>
