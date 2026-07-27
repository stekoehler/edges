<script lang="ts">
  import MenuButton from './MenuButton.svelte'
  import UndoRedoButtons from './UndoRedoButtons.svelte'

  interface Props {
    undoOk: boolean
    redoOk: boolean
    hasDoc: boolean
    hasSelection: boolean
    onUndo: () => void
    onRedo: () => void
    onClearIce: () => void
    onDeselect: () => void
  }

  let {
    undoOk,
    redoOk,
    hasDoc,
    hasSelection,
    onUndo,
    onRedo,
    onClearIce,
    onDeselect,
  }: Props = $props()
</script>

<MenuButton label="Edit" icon="edit_document" iconOnly appearance="icon" disabled={!hasDoc}>
  {#snippet menu()}
    <UndoRedoButtons {undoOk} {redoOk} {onUndo} {onRedo} asMenuItems />
    <div class="menu-sep" role="separator"></div>
    <button
      type="button"
      class="menu-item danger"
      disabled={!hasDoc}
      onclick={onClearIce}
      title="Remove ice positions and blade paths. Elements stay in protocol and timeline."
    >
      Clear ice
    </button>
    <button type="button" class="menu-item" disabled={!hasSelection} onclick={onDeselect}>
      Deselect <span class="menu-kbd">Esc</span>
    </button>
  {/snippet}
</MenuButton>
