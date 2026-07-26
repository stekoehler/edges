<script lang="ts">
  import type { Snippet } from 'svelte'
  import { headerGlint } from '../../studio/headerGlintAction'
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
    onUndo: () => void
    onRedo: () => void
    onNewProgram: () => void
    onOpen: () => void
    onGoToLibrary: () => void
    onVersions: () => void
    onOpenSettings: () => void
    onClearProgram: () => void
    onClearIce: () => void
    onDeselect: () => void
    onStatus?: (text: string | null, kind?: 'info' | 'error') => void
  }

  let {
    context,
    undoOk,
    redoOk,
    hasDoc,
    hasSelection,
    onUndo,
    onRedo,
    onNewProgram,
    onOpen,
    onGoToLibrary,
    onVersions,
    onOpenSettings,
    onClearProgram,
    onClearIce,
    onDeselect,
    onStatus,
  }: Props = $props()
</script>

<header class="topbar material-shell-chrome" data-surface="chrome" use:headerGlint>
  <div class="brand">EDGES</div>
  <div class="file data">
    {@render context()}
  </div>
  <div class="chrome-actions">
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
</header>

<style>
  .topbar {
    display: flex;
    align-items: center;
    gap: 16px;
    padding: 10px 18px;
    border-bottom: 1px solid var(--border-frost-chip);
    background: var(--surface-glass-veil);
    backdrop-filter: blur(var(--material-chrome-blur)) saturate(var(--material-chrome-saturation));
    -webkit-backdrop-filter: blur(var(--material-chrome-blur)) saturate(var(--material-chrome-saturation));
    box-shadow: 0 1px 0 var(--inset-glass-highlight) inset;
    z-index: 100;
    position: relative;
  }
  .brand {
    font-weight: 500;
    letter-spacing: 2.5px;
    font-size: var(--type-lg);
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
  .chrome-actions {
    display: flex;
    align-items: center;
    gap: 8px;
    flex-shrink: 0;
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
  .icon-btn:hover:not(:disabled) {
    background: var(--hover-accent-row);
    border-color: var(--border-accent);
    color: var(--accent);
  }
</style>
