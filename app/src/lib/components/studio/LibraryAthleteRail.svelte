<script lang="ts">
  import { athleteProfile } from '../../store'
  import { resolveComplianceCategory } from '../../studio/ageGroupResolver'
  import { openSettings } from '../../studio/settingsShell'
  import type { LibraryProgramRef } from '../../document/library/types'

  interface Props {
    groupKeys: string[]
    groups: Map<string, LibraryProgramRef[]>
    /** `undefined` = all skaters; string = skater key (empty = unassigned). */
    filterKey: string | undefined
    onFilter: (key: string | undefined) => void
  }

  let { groupKeys, groups, filterKey, onFilter }: Props = $props()

  const sessionCategory = $derived(resolveComplianceCategory($athleteProfile))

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

<nav class="athlete-rail material-shell-pane-body" data-surface="paneBody" aria-label="Skater filter">
  <p class="rail-label">Skaters</p>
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

  <div class="rail-divider" role="separator"></div>

  <p class="rail-label">Session profile</p>
  <div class="session-card">
    {#if $athleteProfile}
      <p class="session-name">{$athleteProfile.label}</p>
      <p class="session-meta data">
        {#if sessionCategory}{sessionCategory}{/if}
        {#if $athleteProfile.age != null}
          {#if sessionCategory} · {/if}{$athleteProfile.age} yrs
        {/if}
      </p>
    {:else}
      <p class="session-name muted">No profile loaded</p>
    {/if}
    <button type="button" class="session-edit" onclick={() => openSettings('data')}>
      Edit profile…
    </button>
  </div>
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
    border: 1px solid var(--border-frost-chip);
    box-shadow: 0 1px 0 var(--inset-glass-highlight) inset;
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
    color: var(--ink);
  }
  .rail-item.active {
    background: var(--hover-accent-row);
    color: var(--ink);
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
  .rail-divider {
    height: 1px;
    margin: 10px 8px;
    background: var(--border-frost-chip);
  }
  .session-card {
    margin: 0 6px 6px;
    padding: 10px 10px 8px;
    border-radius: var(--control-radius);
    border: 1px solid var(--border-frost);
    background: var(--surface-input-overlay);
  }
  .session-name {
    margin: 0 0 4px;
    font-size: var(--type-md-plus);
    font-weight: 600;
    color: var(--ink);
  }
  .session-name.muted {
    font-weight: 500;
    color: var(--edge);
  }
  .session-meta {
    margin: 0 0 8px;
    font-size: var(--type-md);
    color: var(--edge);
  }
  .session-edit {
    border: none;
    background: none;
    padding: 0;
    font: inherit;
    font-size: var(--type-md);
    color: var(--accent);
    cursor: pointer;
    text-decoration: underline;
    text-underline-offset: 2px;
  }
</style>
