<script lang="ts">
  import { toggleRosterKnown } from '../../store'
  import type { RosterEntry } from '../../types-athlete'
  import { isJumpCellKnown, resolveJumpCell } from '../../studio/jumpRoster'
  import { DEFAULT_SUCCESS_RATE } from '../../studio/rosterSuccess'
  import { openRosterSuccessMenu } from '../../studio/rosterSuccessMenu'
  import { JUMP_COLUMNS, JUMP_ROTATIONS, jumpCode } from '../../studio/rosterGrid'
  import RosterMatrixCell from './RosterMatrixCell.svelte'

  interface Props {
    entries: RosterEntry[]
    defaultSuccessRate?: number
    selected?: string | null
    onapply?: (code: string) => void
    disabled?: boolean
    showRates?: boolean
  }

  let {
    entries,
    defaultSuccessRate = DEFAULT_SUCCESS_RATE,
    selected = null,
    onapply,
    disabled = false,
    showRates = true,
  }: Props = $props()

  function onCellClick(code: string) {
    if (disabled) return
    toggleRosterKnown('jumps', code, defaultSuccessRate)
  }

  function onCellContextMenu(code: string, e: MouseEvent) {
    if (!showRates) return
    e.preventDefault()
    const resolution = resolveJumpCell(entries, code)
    if (!isJumpCellKnown(resolution)) return
    openRosterSuccessMenu({
      clientX: e.clientX,
      clientY: e.clientY,
      category: 'jumps',
      code,
      currentRate: resolution.successRate ?? defaultSuccessRate,
    })
  }

  function onCellDblClick(code: string) {
    const resolution = resolveJumpCell(entries, code)
    if (!isJumpCellKnown(resolution)) return
    if (selected && onapply) onapply(code)
  }
</script>

<div class="jump-grid-wrap" class:disabled>
  <table class="matrix">
    <thead>
      <tr>
        <th class="corner" aria-hidden="true"></th>
        {#each JUMP_COLUMNS as col}
          <th class="col-head data">{col.label}</th>
        {/each}
      </tr>
    </thead>
    <tbody>
      {#each JUMP_ROTATIONS as rot}
        <tr>
          <th class="row-head data">{rot}</th>
          {#each JUMP_COLUMNS as col}
            {@const code = jumpCode(rot, col.type)}
            {@const resolution = resolveJumpCell(entries, code)}
            <td>
              <RosterMatrixCell
                {code}
                state={resolution.state}
                successRate={showRates ? resolution.successRate : undefined}
                compact
                onclick={() => onCellClick(code)}
                oncontextmenu={(e) => onCellContextMenu(code, e)}
                ondblclick={() => onCellDblClick(code)}
              />
            </td>
          {/each}
        </tr>
      {/each}
    </tbody>
  </table>
  <p class="grid-note">
    Click toggles known / not known. Dashed = implied from a harder jump of the same type. Right-click
    known cell to set success rate.
  </p>
</div>

<style>
  .jump-grid-wrap.disabled {
    opacity: 0.5;
    pointer-events: none;
  }
  .jump-grid-wrap {
    display: flex;
    flex-direction: column;
    gap: 8px;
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
    width: 18px;
  }
  td {
    padding: 0;
    vertical-align: middle;
  }
  .grid-note {
    margin: 0;
    font-size: 8px;
    line-height: 1.35;
    color: var(--edge);
  }
</style>
