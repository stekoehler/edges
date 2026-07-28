<script lang="ts">
  import type { LibraryProgramRef } from '../../document/library/types'

  interface Props {
    groupKeys: string[]
    groups: Map<string, LibraryProgramRef[]>
    /** `undefined` = all skaters; string = skater key (empty = unassigned). */
    filterKey: string | undefined
    onFilter: (key: string | undefined) => void
  }

  let { groupKeys, groups, filterKey, onFilter }: Props = $props()

  function skaterLabel(key: string): string {
    return key.trim() || 'Unassigned'
  }

  function countFor(key: string): number {
    return groups.get(key)?.length ?? 0
  }

  function totalCount(): number {
    let n = 0
    for (const list of groups.values()) n += list.length
    return n
  }
</script>

<nav class="athlete-rail glass-card" aria-label="Programs by skater">
  <p class="rail-label">Programs by skater</p>
  <button
    type="button"
    class="rail-item"
    class:active={filterKey === undefined}
    onclick={() => onFilter(undefined)}
  >
    <span class="rail-item-label">All programs</span>
    <span class="rail-item-count data">{totalCount()}</span>
  </button>
  {#each groupKeys as key (key || '__unassigned')}
    <button
      type="button"
      class="rail-item"
      class:active={filterKey === key}
      onclick={() => onFilter(key)}
    >
      <span class="rail-item-label">{skaterLabel(key)}</span>
      <span class="rail-item-count data">{countFor(key)}</span>
    </button>
  {/each}
</nav>

<style>
  .athlete-rail {
    display: flex;
    flex-direction: column;
    gap: 2px;
    min-height: 0;
    overflow-y: auto;
    padding: 12px 10px;
    margin: 12px 0 12px 12px;
    border-radius: var(--material-pane-radius, 20px);
  }
  .rail-label {
    margin: 4px 8px 6px;
    font-size: var(--type-caption);
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: var(--edge);
    font-weight: 600;
  }
  .rail-item {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    width: 100%;
    text-align: left;
    padding: 7px 10px;
    border: none;
    border-radius: var(--control-radius);
    background: transparent;
    color: var(--edge);
    font-size: var(--type-md);
    font-family: inherit;
    cursor: pointer;
  }
  .rail-item:hover {
    background: var(--surface-glass-faint);
    color: var(--text);
  }
  .rail-item.active {
    background: var(--hover-accent-row);
    color: var(--text);
    font-weight: 600;
  }
  .rail-item-label {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .rail-item-count {
    flex-shrink: 0;
    font-size: var(--type-caption);
    color: var(--edge);
    opacity: 0.85;
  }
</style>
