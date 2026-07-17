<script lang="ts">
  import ElementBuilder from './design/ElementBuilder.svelte'
  import PcsTab from './design/PcsTab.svelte'

  interface Props {
    selected?: string | null
  }

  let { selected = null }: Props = $props()

  type Tab = 'jump' | 'spin' | 'step' | 'pcs'
  let tab = $state<Tab>('jump')
  let statusMsg = $state('')
  let previewCode = $state('')

  $effect(() => {
    if (tab === 'pcs') previewCode = ''
  })

  function onBuilt(detail: { code: string }) {
    statusMsg = detail.code ? `Built ${detail.code}` : ''
  }

  function onPreview(code: string) {
    previewCode = code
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
      <div class="preview data" class:empty={!previewCode}>{previewCode || '—'}</div>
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
  }
  .bar {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 6px 12px;
    flex: 0 0 auto;
    border-bottom: 1px solid rgba(185, 215, 234, 0.35);
    min-height: 36px;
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
