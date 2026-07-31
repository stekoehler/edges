<script lang="ts">
  import type { SpinLevel, SpinType } from '../../elementCode'
  import { SPIN_LEVELS, SPIN_TYPES, spinCode } from '../../studio/rosterGrid'

  interface Props {
    selected: readonly string[]
    ontogglecell?: (code: string) => void
    ontogglerow?: (type: SpinType) => void
    ontogglecol?: (level: SpinLevel) => void
  }

  let { selected, ontogglecell, ontogglerow, ontogglecol }: Props = $props()

  const selectedSet = $derived(new Set(selected))

  function codesForRow(type: SpinType): string[] {
    return SPIN_LEVELS.map((level) => spinCode(type, level))
  }

  function codesForCol(level: SpinLevel): string[] {
    return SPIN_TYPES.map((type) => spinCode(type, level))
  }

  function rowActive(type: SpinType): boolean {
    return codesForRow(type).every((c) => selectedSet.has(c))
  }

  function rowPartial(type: SpinType): boolean {
    const codes = codesForRow(type)
    const n = codes.filter((c) => selectedSet.has(c)).length
    return n > 0 && n < codes.length
  }

  function colActive(level: SpinLevel): boolean {
    return codesForCol(level).every((c) => selectedSet.has(c))
  }

  function colPartial(level: SpinLevel): boolean {
    const codes = codesForCol(level)
    const n = codes.filter((c) => selectedSet.has(c)).length
    return n > 0 && n < codes.length
  }

  function cellTitle(code: string, on: boolean): string {
    return on ? `${code} — blocked · click to allow` : `${code} — click to block`
  }
</script>

<div class="spin-grid-wrap">
  <table class="roster-matrix roster-matrix--wide-label">
    <thead>
      <tr>
        <th class="corner" aria-hidden="true"></th>
        {#each SPIN_LEVELS as level}
          <th class="col-head">
            <button
              type="button"
              class="head-btn data"
              class:active={colActive(level)}
              class:partial={colPartial(level)}
              title="All level {level} spins — click to toggle"
              onclick={() => ontogglecol?.(level)}
            >
              {level}
            </button>
          </th>
        {/each}
      </tr>
    </thead>
    <tbody>
      {#each SPIN_TYPES as type}
        <tr>
          <th class="row-head wide">
            <button
              type="button"
              class="head-btn data row-type"
              class:active={rowActive(type)}
              class:partial={rowPartial(type)}
              title="All {type} spins — click to toggle"
              onclick={() => ontogglerow?.(type)}
            >
              {type}
            </button>
          </th>
          {#each SPIN_LEVELS as level}
            {@const code = spinCode(type, level)}
            {@const on = selectedSet.has(code)}
            <td>
              <button
                type="button"
                class="cell data block"
                class:active={on}
                title={cellTitle(code, on)}
                onclick={() => ontogglecell?.(code)}
              >
                <span class="code">{code}</span>
              </button>
            </td>
          {/each}
        </tr>
      {/each}
    </tbody>
  </table>
</div>

<style>
  .spin-grid-wrap {
    display: flex;
    flex-direction: column;
    gap: 8px;
    width: 100%;
    min-width: 0;
  }

  .head-btn {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 100%;
    min-height: var(--control-height-chip);
    padding: 0 var(--space-1);
    border: 1px solid var(--border-frost-medium);
    border-radius: var(--control-radius);
    background: var(--surface-input-light);
    color: var(--edge);
    font-size: var(--type-micro);
    font-weight: 500;
    cursor: pointer;
  }

  .head-btn.row-type {
    justify-content: flex-start;
    padding-inline: var(--space-2);
  }

  .head-btn:hover {
    background: var(--surface-pane-faint);
    border-color: var(--border-frost);
  }

  .head-btn.active {
    border-color: var(--border-accent-medium);
    background: var(--surface-accent-faint);
    color: var(--ink);
  }

  .head-btn.partial {
    border-style: dashed;
  }

  .cell {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 100%;
    box-sizing: border-box;
    min-width: 0;
    min-height: var(--control-height-chip);
    padding: 0 var(--space-1);
    border: 1px solid var(--border-frost-medium);
    border-radius: var(--control-radius);
    background: var(--surface-input-light);
    color: var(--edge);
    font-size: var(--type-micro);
    line-height: 1.1;
    cursor: pointer;
  }

  .cell.block:hover {
    background: var(--surface-warn);
    border-color: var(--border-warn-subtle);
  }

  .cell.block.active {
    background: var(--surface-warn);
    border-color: var(--warn);
    color: var(--ink);
  }

  .code {
    font-weight: 500;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    max-width: 100%;
  }
</style>
