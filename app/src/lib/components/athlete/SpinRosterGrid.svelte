<script lang="ts">
  import { toggleRosterKnown } from '../../store'
  import type { RosterEntry } from '../../types-athlete'
  import { isRosterCodeKnown } from '../../studio/jumpRoster'
  import { DEFAULT_SUCCESS_RATE, entrySuccessRate } from '../../studio/rosterSuccess'
  import { openRosterSuccessMenu } from '../../studio/rosterSuccessMenu'
  import { SPIN_LEVELS, SPIN_TYPES, otherSpinEntries, rosterCellState, spinCode } from '../../studio/rosterGrid'
  import RosterMatrixCell from './RosterMatrixCell.svelte'

  interface Props {
    entries: RosterEntry[]
    defaultSuccessRate?: number
    onapply?: (code: string) => void
    disabled?: boolean
    showRates?: boolean
  }

  let {
    entries,
    defaultSuccessRate = DEFAULT_SUCCESS_RATE,
    onapply,
    disabled = false,
    showRates = true,
  }: Props = $props()

  const others = $derived(otherSpinEntries(entries))

  function openMenu(code: string, e: MouseEvent, current?: number) {
    if (!showRates) return
    e.preventDefault()
    if (!isRosterCodeKnown(entries, code)) return
    openRosterSuccessMenu({
      clientX: e.clientX,
      clientY: e.clientY,
      category: 'spins',
      code,
      currentRate: current ?? defaultSuccessRate,
    })
  }

  function onCellClick(code: string) {
    if (disabled) return
    toggleRosterKnown('spins', code, defaultSuccessRate)
  }
</script>

<div class:disabled>
<table class="matrix">
  <thead>
    <tr>
      <th class="corner" aria-hidden="true"></th>
      {#each SPIN_LEVELS as level}
        <th class="col-head data">{level}</th>
      {/each}
    </tr>
  </thead>
  <tbody>
    {#each SPIN_TYPES as type}
      <tr>
        <th class="row-head data">{type}</th>
        {#each SPIN_LEVELS as level}
          {@const code = spinCode(type, level)}
          {@const state = rosterCellState(entries, code)}
          {@const entry = entries.find((e) => e.code === code)}
          <td>
            <RosterMatrixCell
              {code}
              {state}
              successRate={showRates ? entrySuccessRate(entry) : undefined}
              compact
              onclick={() => onCellClick(code)}
              oncontextmenu={(e) => openMenu(code, e, entrySuccessRate(entry))}
              ondblclick={() => state === 'active' && onapply?.(code)}
            />
          </td>
        {/each}
      </tr>
    {/each}
  </tbody>
</table>

{#if others.length > 0}
  <div class="variants">
    <div class="variant-label">Variants (F/C)</div>
    <div class="variant-chips">
      {#each others as entry (entry.code)}
        <button
          type="button"
          class="variant data"
          class:known={isRosterCodeKnown(entries, entry.code)}
          onclick={() => !disabled && toggleRosterKnown('spins', entry.code, defaultSuccessRate)}
          oncontextmenu={(e) => openMenu(entry.code, e, entrySuccessRate(entry))}
          ondblclick={() => onapply?.(entry.code)}
        >
          {entry.code}
          {#if showRates && entrySuccessRate(entry) != null && isRosterCodeKnown(entries, entry.code)}
            <span class="pct">{Math.round((entrySuccessRate(entry) ?? 0) * 100)}%</span>
          {/if}
        </button>
      {/each}
    </div>
  </div>
{/if}
</div>

<style>
  div.disabled {
    opacity: 0.5;
    pointer-events: none;
  }
  .matrix {
    width: 100%;
    border-collapse: separate;
    border-spacing: 3px;
    table-layout: fixed;
  }
  .corner,
  .row-head,
  .col-head {
    font-size: 8px;
    font-weight: 500;
    color: var(--edge);
    text-align: center;
    padding: 0;
  }
  .row-head {
    width: 34px;
    text-align: left;
    padding-right: 4px;
  }
  td {
    padding: 0;
    vertical-align: middle;
  }
  .variants {
    margin-top: 10px;
    display: flex;
    flex-direction: column;
    gap: 4px;
  }
  .variant-label {
    font-size: 8px;
    letter-spacing: 0.5px;
    text-transform: uppercase;
    color: var(--edge);
  }
  .variant-chips {
    display: flex;
    flex-wrap: wrap;
    gap: 5px;
  }
  .variant {
    padding: 4px 7px;
    font-size: 9px;
    border: 1px solid rgba(185, 215, 234, 0.55);
    border-radius: 4px;
    background: rgba(255, 255, 255, 0.35);
    cursor: pointer;
    color: var(--ink);
    display: flex;
    gap: 4px;
    align-items: center;
    opacity: 0.45;
  }
  .variant.known {
    opacity: 1;
    background: rgba(var(--teal-rgb), 0.14);
    border-color: rgba(var(--forest-rgb), 0.55);
    color: var(--accent-forest);
  }
  .pct {
    font-size: 8px;
    color: var(--edge);
  }
  .variant:hover {
    background: rgba(118, 159, 205, 0.15);
  }
</style>
