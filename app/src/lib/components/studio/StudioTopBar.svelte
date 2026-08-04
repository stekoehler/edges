<script lang="ts">
  import type { Snippet } from 'svelte'
  import { documentStorage } from '../../document/storage/browser'
  import { headerGlint } from '../../studio/headerGlintAction'
  import EdgesWordmark from '../brand/EdgesWordmark.svelte'
  import EditMenu from './EditMenu.svelte'
  import MaterialSymbol from './MaterialSymbol.svelte'
  import ProgramMenu from './ProgramMenu.svelte'
  import UndoRedoButtons from './UndoRedoButtons.svelte'

  interface Props {
    context: Snippet
    undoOk: boolean
    redoOk: boolean
    hasDoc: boolean
    hasSelection: boolean
    libraryMode?: boolean
    vaultName?: string | null
    scanSkipped?: number
    libraryScanning?: boolean
    libraryLoading?: boolean
    onUndo: () => void
    onRedo: () => void
    onNewProgram: () => void
    onOpen: () => void
    onGoToLibrary: () => void
    onVersions: () => void
    onOpenSettings: () => void
    onOpenHelp: () => void
    onClearProgram: () => void
    onClearIce: () => void
    onDeselect: () => void
    onChooseVault?: () => void
    onRescanVault?: () => void
    onStatus?: (text: string | null, kind?: 'info' | 'error') => void
  }

  let {
    context,
    undoOk,
    redoOk,
    hasDoc,
    hasSelection,
    libraryMode = false,
    vaultName = null,
    scanSkipped = 0,
    libraryScanning = false,
    libraryLoading = false,
    onUndo,
    onRedo,
    onNewProgram,
    onOpen,
    onGoToLibrary,
    onVersions,
    onOpenSettings,
    onOpenHelp,
    onClearProgram,
    onClearIce,
    onDeselect,
    onChooseVault,
    onRescanVault,
    onStatus,
  }: Props = $props()

  const fsaa = documentStorage.fsaaAvailable()
  const vaultPathLabel = $derived(
    vaultName
      ? `${vaultName}${scanSkipped ? ` · ${scanSkipped} skipped` : ''}`
      : fsaa
        ? 'No folder chosen — recents only'
        : 'Recents only — use Chrome or Edge for folder browse',
  )
</script>

<header
  class="topbar material-shell-chrome"
  class:library-mode={libraryMode}
  data-surface="chrome"
  use:headerGlint
>
  {#if libraryMode}
    <div class="library-leading">
      <EdgesWordmark />
      <div class="library-context data">
        <span class="library-title">Library</span>
        <span class="library-sep" aria-hidden="true">|</span>
        <span class="library-path" title={vaultPathLabel}>{vaultPathLabel}</span>
      </div>
    </div>
    <div class="chrome-actions">
      {#if fsaa}
        <button
          type="button"
          class="chrome-btn"
          disabled={libraryScanning}
          onclick={() => onChooseVault?.()}
        >
          {vaultName ? 'Change folder' : 'Choose folder…'}
        </button>
        {#if vaultName}
          <button
            type="button"
            class="chrome-btn"
            disabled={libraryScanning || libraryLoading}
            onclick={() => onRescanVault?.()}
          >
            Rescan
          </button>
        {/if}
      {/if}
      <button type="button" class="chrome-btn chrome-btn-primary" onclick={onNewProgram}>New program</button>
      <ProgramMenu
        hasDoc={false}
        {onNewProgram}
        {onOpen}
        {onGoToLibrary}
        {onVersions}
        {onClearProgram}
        {onStatus}
      />
      <button type="button" class="icon-btn help-btn" onclick={onOpenHelp} title="Help" aria-label="Help">
        <span aria-hidden="true">?</span>
      </button>
      <button
        type="button"
        class="icon-btn settings-btn"
        onclick={onOpenSettings}
        title="Settings (⌘,)"
        aria-label="Settings"
      >
        <MaterialSymbol name="settings" size={16} />
      </button>
    </div>
  {:else}
    <EdgesWordmark />
    <div class="file data">
      {@render context()}
    </div>
    <div class="chrome-actions">
      <div class="chrome-cluster" aria-label="Document commands">
        <UndoRedoButtons {undoOk} {redoOk} {onUndo} {onRedo} />
        <ProgramMenu
          {hasDoc}
          {onNewProgram}
          {onOpen}
          {onGoToLibrary}
          {onVersions}
          {onClearProgram}
          {onStatus}
        />
        <EditMenu
          {undoOk}
          {redoOk}
          {hasDoc}
          {hasSelection}
          {onUndo}
          {onRedo}
          {onClearIce}
          {onDeselect}
        />
      </div>
      <button type="button" class="icon-btn help-btn" onclick={onOpenHelp} title="Help" aria-label="Help">
        <span aria-hidden="true">?</span>
      </button>
      <button
        type="button"
        class="icon-btn settings-btn"
        onclick={onOpenSettings}
        title="Settings (⌘,)"
        aria-label="Settings"
      >
        <MaterialSymbol name="settings" size={16} />
      </button>
    </div>
  {/if}
</header>

<style>
  .topbar {
    --topbar-brand-height: calc(var(--control-height-button) + var(--space-3));
    display: flex;
    align-items: center;
    gap: 16px;
    padding: calc(6px * var(--ui-scale)) 18px;
    border-bottom: 1px solid var(--border-frost-chip);
    background: var(--surface-glass-veil);
    backdrop-filter: blur(var(--material-chrome-blur)) saturate(var(--material-chrome-saturation));
    -webkit-backdrop-filter: blur(var(--material-chrome-blur)) saturate(var(--material-chrome-saturation));
    box-shadow: 0 1px 0 var(--inset-glass-highlight) inset;
    z-index: 100;
    position: relative;
    flex-shrink: 0;
  }
  .topbar.library-mode {
    padding: calc(6px * var(--ui-scale)) 18px;
    gap: 12px;
  }
  .library-leading {
    display: flex;
    align-items: center;
    gap: 16px;
    min-width: 0;
    flex-shrink: 1;
  }
  .file {
    color: var(--edge);
    font-size: var(--type-md);
    flex: 1;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    display: flex;
    align-items: center;
    gap: 0;
    min-width: 0;
  }
  .library-context {
    display: flex;
    flex-direction: row;
    align-items: center;
    gap: 10px;
    min-width: 0;
    line-height: 1.25;
    text-align: left;
    overflow: hidden;
  }
  .library-title {
    flex-shrink: 0;
    font-size: var(--type-sm);
    font-weight: 500;
    letter-spacing: 1.4px;
    text-transform: uppercase;
    color: var(--edge);
  }
  .library-sep {
    flex-shrink: 0;
    font-size: var(--type-md);
    color: var(--edge);
    opacity: 0.55;
    user-select: none;
  }
  .library-path {
    flex: 1;
    min-width: 0;
    font-size: var(--type-md);
    color: var(--edge);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .chrome-actions {
    display: flex;
    align-items: center;
    gap: 8px;
    flex-shrink: 0;
    flex-wrap: wrap;
    justify-content: flex-end;
    margin-left: auto;
  }
  .chrome-cluster {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    padding: 3px;
    border: 1px solid var(--border-frost-chip);
    border-radius: var(--control-radius);
    background: color-mix(in oklch, var(--surface-glass-faint) 72%, transparent);
    box-shadow: 0 1px 0 var(--inset-glass-highlight) inset;
  }
  .chrome-btn {
    border: 1px solid var(--border-frost-strong);
    padding: 6px 12px;
    font-size: var(--type-md);
    font-family: inherit;
    cursor: pointer;
    border-radius: var(--control-radius);
    background: var(--surface-input-overlay);
    color: var(--text);
    white-space: nowrap;
  }
  .chrome-btn:hover:not(:disabled) {
    background: var(--hover-accent-row);
    border-color: var(--border-accent);
  }
  .chrome-btn:disabled {
    opacity: 0.55;
    cursor: not-allowed;
  }
  .chrome-btn-primary {
    background: var(--surface-accent-emphasis);
    border-color: var(--active-accent-border);
    color: var(--text);
    font-weight: 600;
  }
  .icon-btn {
    width: var(--control-height-button);
    height: var(--control-height-button);
    display: inline-flex;
    align-items: center;
    justify-content: center;
    border: 1px solid var(--border-frost);
    background: var(--surface-control-bg);
    color: var(--text);
    border-radius: var(--control-radius);
    font-family: inherit;
    cursor: pointer;
    padding: 0;
  }
  .help-btn span {
    font-size: var(--type-base);
    font-weight: 600;
    line-height: 1;
  }
  .icon-btn:hover:not(:disabled) {
    background: var(--hover-accent-row);
    border-color: var(--border-accent);
    color: var(--accent);
  }
</style>
