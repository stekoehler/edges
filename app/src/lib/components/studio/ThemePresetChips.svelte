<script lang="ts">
  type Chip = { id: string; label: string; description?: string }

  interface Props {
    chips: Chip[]
    activeId?: string | null
    ariaLabel: string
    showDelete?: boolean
    /** Keep chips on one row (horizontal scroll when overflow). */
    singleRow?: boolean
    onSelect: (id: string) => void
    onDelete?: (id: string) => void
  }

  let {
    chips,
    activeId = null,
    ariaLabel,
    showDelete = false,
    singleRow = false,
    onSelect,
    onDelete,
  }: Props = $props()
</script>

<div
  class="preset-chips"
  class:preset-chips--single-row={singleRow}
  role="listbox"
  aria-label={ariaLabel}
>
  {#each chips as chip (chip.id)}
    <button
      type="button"
      class="preset-chip"
      class:current={activeId === chip.id}
      class:material-shell-accent={activeId === chip.id}
      title={chip.description ?? chip.label}
      onclick={() => onSelect(chip.id)}
    >
      {chip.label}
      {#if showDelete && onDelete}
        <span
          class="chip-delete"
          role="button"
          tabindex="0"
          aria-label="Delete {chip.label}"
          onclick={(e) => {
            e.stopPropagation()
            onDelete(chip.id)
          }}
          onkeydown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault()
              e.stopPropagation()
              onDelete(chip.id)
            }
          }}
        >×</span>
      {/if}
    </button>
  {/each}
</div>

<style>
  .preset-chips {
    display: flex;
    flex-wrap: wrap;
    gap: 5px;
  }
  .preset-chips--single-row {
    flex-wrap: nowrap;
    max-width: 100%;
    overflow-x: auto;
    -webkit-overflow-scrolling: touch;
    scrollbar-width: thin;
  }
  .preset-chips--single-row .preset-chip {
    flex-shrink: 0;
  }
  .preset-chip {
    height: var(--control-height-chip);
    padding: 0 8px;
    font-size: var(--type-caption);
    border: 1px solid var(--border-frost);
    border-radius: var(--control-radius);
    background: var(--surface-input);
    color: var(--ink);
    cursor: pointer;
    font-family: inherit;
    display: inline-flex;
    align-items: center;
    gap: 4px;
  }
  .preset-chip:hover {
    background: var(--surface-accent-soft);
  }
  .preset-chip.current {
    border-color: var(--active-accent-border);
    background: var(--hover-accent-medium);
    font-weight: 600;
  }
  .chip-delete {
    font-size: var(--type-md);
    line-height: 1;
    opacity: 0.55;
    padding: 0 2px;
  }
  .chip-delete:hover {
    opacity: 1;
  }
</style>
