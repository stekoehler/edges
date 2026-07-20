<script lang="ts">
  import { setRosterSuccessRate, toggleRosterKnown } from '../../store'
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
    view?: 'known' | 'rates'
  }

  let {
    entries,
    defaultSuccessRate = DEFAULT_SUCCESS_RATE,
    selected = null,
    onapply,
    disabled = false,
    view = 'known',
  }: Props = $props()

  function onCellClick(code: string) {
    if (disabled) return
    toggleRosterKnown('jumps', code, defaultSuccessRate)
  }

  function onCellContextMenu(code: string, e: MouseEvent) {
    if (view === 'rates') return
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
  <table class="roster-matrix roster-matrix--narrow-label">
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
                successRate={resolution.successRate ?? defaultSuccessRate}
                {view}
                compact
                onclick={() => onCellClick(code)}
                oncontextmenu={(e) => onCellContextMenu(code, e)}
                ondblclick={() => onCellDblClick(code)}
                onRateChange={(rate) => setRosterSuccessRate('jumps', code, rate)}
              />
            </td>
          {/each}
        </tr>
      {/each}
    </tbody>
  </table>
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
    width: 100%;
    min-width: 0;
  }
</style>
