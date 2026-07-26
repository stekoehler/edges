<script lang="ts">
  import type { JumpType } from '../../elementCode'
  import { JUMP_COLUMNS, JUMP_ROTATIONS, jumpCode } from '../../studio/rosterGrid'

  export type JumpGridMode = 'mandatory' | 'block'

  interface Props {
    mode: JumpGridMode
    selected: readonly string[]
    /** Row headers toggle whole revolution tiers — sensible for block only. */
    allowRowToggle?: boolean
    ontogglecell?: (code: string) => void
    ontogglerow?: (rotation: number) => void
    ontogglecol?: (type: JumpType) => void
  }

  let {
    mode,
    selected,
    allowRowToggle = mode === 'block',
    ontogglecell,
    ontogglerow,
    ontogglecol,
  }: Props = $props()

  const selectedSet = $derived(new Set(selected))

  function rowActive(rot: number): boolean {
    return codesForRow(rot).every((c) => selectedSet.has(c))
  }

  function rowPartial(rot: number): boolean {
    const codes = codesForRow(rot)
    const n = codes.filter((c) => selectedSet.has(c)).length
    return n > 0 && n < codes.length
  }

  function colActive(type: JumpType): boolean {
    return codesForCol(type).every((c) => selectedSet.has(c))
  }

  function colPartial(type: JumpType): boolean {
    const codes = codesForCol(type)
    const n = codes.filter((c) => selectedSet.has(c)).length
    return n > 0 && n < codes.length
  }

  function codesForRow(rot: number): string[] {
    return JUMP_COLUMNS.map((col) => jumpCode(rot, col.type))
  }

  function codesForCol(type: JumpType): string[] {
    return JUMP_ROTATIONS.map((rot) => jumpCode(rot, type))
  }

  function cellTitle(code: string, on: boolean): string {
    if (mode === 'mandatory') {
      return on ? `${code} — mandatory · click to clear` : `${code} — click to require`
    }
    return on ? `${code} — blocked · click to allow` : `${code} — click to block`
  }

  function rowTitle(rot: number): string {
    const label = rot === 1 ? 'single' : rot === 2 ? 'double' : rot === 3 ? 'triple' : 'quad'
    return `All ${label}s — click to toggle`
  }

  function colTitle(label: string): string {
    return `All ${label} jumps — click to toggle`
  }
</script>

<div class="jump-grid-wrap">
  <table class="roster-matrix roster-matrix--narrow-label">
    <thead>
      <tr>
        <th class="corner" aria-hidden="true"></th>
        {#each JUMP_COLUMNS as col}
          <th class="col-head">
            <button
              type="button"
              class="head-btn data"
              class:active={colActive(col.type)}
              class:partial={colPartial(col.type)}
              title={colTitle(col.label)}
              onclick={() => ontogglecol?.(col.type)}
            >
              {col.label}
            </button>
          </th>
        {/each}
      </tr>
    </thead>
    <tbody>
      {#each JUMP_ROTATIONS as rot}
        <tr>
          <th class="row-head">
            {#if allowRowToggle}
              <button
                type="button"
                class="head-btn data"
                class:active={rowActive(rot)}
                class:partial={rowPartial(rot)}
                title={rowTitle(rot)}
                onclick={() => ontogglerow?.(rot)}
              >
                {rot}
              </button>
            {:else}
              <span class="row-label data" title="Revolution count">{rot}</span>
            {/if}
          </th>
          {#each JUMP_COLUMNS as col}
            {@const code = jumpCode(rot, col.type)}
            {@const on = selectedSet.has(code)}
            <td>
              <button
                type="button"
                class="cell data"
                class:mandatory={mode === 'mandatory'}
                class:block={mode === 'block'}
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
  .jump-grid-wrap {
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

  .row-label {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 100%;
    min-height: var(--control-height-chip);
    font-size: var(--type-micro);
    font-weight: 500;
    color: var(--edge);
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

  .cell.mandatory:hover {
    background: var(--surface-success);
    border-color: var(--border-success-subtle);
  }

  .cell.mandatory.active {
    background: var(--surface-success-medium);
    border-color: var(--border-success);
    color: var(--status-success-text);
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
