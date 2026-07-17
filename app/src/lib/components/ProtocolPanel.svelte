<script lang="ts">
  import { checkCompliance, isCompliant } from '../engine/compliance'
  import { elementValue } from '../engine/score'
  import { athleteProfile, updateElement, updateEvent } from '../store'
  import { enabledCodes } from '../types-athlete'
  import type { ProgramDocument, ProgramEvent } from '../types'

  interface Props {
    doc: ProgramDocument
    selected?: string | null
    onSelect?: (id: string) => void
  }

  let { doc, selected = null, onSelect }: Props = $props()

  const profileId = $derived(doc.ruleset?.id ?? '—')
  const findings = $derived(checkCompliance(doc))
  const compliant = $derived(isCompliant(findings))

  const elementEvents = $derived(
    doc.events.filter((e) => e.kind === 'element' && e.element),
  )

  let jumpPass = 0
  const rows = $derived.by(() => {
    let jp = 0
    return elementEvents.map((e, i) => {
      const isJump = e.element!.type?.includes('jump')
      const pass = isJump ? ++jp : null
      const bv = e.element!.plannedBaseValue ?? elementValue(e.element!.code, doc) ?? 0
      const goe = e.element!.plannedGOE ?? 0
      return {
        id: e.id,
        num: i + 1,
        pass,
        code: e.element!.code,
        element: formatElementKind(e),
        bv,
        goe,
        status: 'planned',
      }
    })
  })

  const selectedEvent = $derived(
    doc.events.find((e) => e.id === selected) ?? null,
  ) as ProgramEvent | null

  let roster = $state<import('../types-athlete').AthleteProfile | null>(null)
  athleteProfile.subscribe((v) => {
    roster = v
  })

  const rosterPicks = $derived.by(() => {
    if (!roster || !selectedEvent?.element) return []
    const t = selectedEvent.element.type ?? ''
    if (t.includes('jump')) return enabledCodes(roster.roster.jumps)
    if (t === 'spin') return enabledCodes(roster.roster.spins)
    if (t.includes('step')) return enabledCodes(roster.roster.steps)
    return [
      ...enabledCodes(roster.roster.jumps),
      ...enabledCodes(roster.roster.spins),
      ...enabledCodes(roster.roster.steps),
    ]
  })

  function pickRosterCode(code: string) {
    if (!selectedEvent?.element) return
    updateElement(selectedEvent.id, { code })
  }

  function formatElementKind(e: ProgramEvent): string {
    const t = e.element?.type ?? ''
    if (t.includes('jump')) return 'Jump'
    if (t === 'spin') return 'Spin'
    if (t.includes('step')) return 'Step seq'
    if (t.includes('choreo')) return 'Choreo'
    return e.element?.type ?? e.kind
  }

  function onCodeInput(e: Event) {
    if (!selectedEvent?.element) return
    updateElement(selectedEvent.id, { code: (e.target as HTMLInputElement).value })
  }

  function onGoeInput(e: Event) {
    if (!selectedEvent?.element) return
    const v = parseFloat((e.target as HTMLInputElement).value)
    updateElement(selectedEvent.id, { plannedGOE: Number.isFinite(v) ? v : 0 })
  }

  function onBvInput(e: Event) {
    if (!selectedEvent?.element) return
    const v = parseFloat((e.target as HTMLInputElement).value)
    updateElement(selectedEvent.id, { plannedBaseValue: Number.isFinite(v) ? v : 0 })
  }

  function onLabelInput(e: Event) {
    if (!selectedEvent) return
    updateEvent(selectedEvent.id, { label: (e.target as HTMLInputElement).value })
  }

  function onStartInput(e: Event) {
    if (!selectedEvent) return
    const v = parseFloat((e.target as HTMLInputElement).value)
    if (!Number.isFinite(v)) return
    updateEvent(selectedEvent.id, { time: { ...selectedEvent.time, startSec: v } })
  }
</script>

<div class="protocol pane-fill">
  <div class="bar">
    <span class="profile data">{profileId}</span>
    <span class="{compliant ? 'ok' : 'bad'}">{compliant ? 'COMPLIANT' : 'ISSUES'}</span>
  </div>

  <div class="table-wrap">
    <table>
      <thead>
        <tr>
          <th>#</th>
          <th>Code</th>
          <th>Element</th>
          <th>BV</th>
          <th>GOE</th>
          <th>Status</th>
        </tr>
      </thead>
      <tbody>
        {#each rows as row (row.id)}
          <tr
            class:sel={selected === row.id}
            onclick={() => onSelect?.(row.id)}
            onkeydown={(e) => e.key === 'Enter' && onSelect?.(row.id)}
            role="button"
            tabindex="0"
          >
            <td class="data">{row.pass ?? row.num}</td>
            <td class="data code-cell">{row.code}</td>
            <td>{row.element}</td>
            <td class="data">{row.bv.toFixed(2)}</td>
            <td class="data goe">{row.goe >= 0 ? '+' : ''}{row.goe.toFixed(2)}</td>
            <td class="status">{row.status}</td>
          </tr>
        {/each}
      </tbody>
    </table>
  </div>

  <div class="detail">
    <div class="detail-head">Selected element</div>
    {#if selectedEvent}
      <div class="detail-body">
        <div class="hero data">{selectedEvent.element?.code ?? selectedEvent.kind}</div>
        <div class="sub">{formatElementKind(selectedEvent)} · {selectedEvent.kind}</div>
        <div class="fields">
          <label>
            <span>Code</span>
            <input class="data" value={selectedEvent.element?.code ?? ''} oninput={onCodeInput} />
          </label>
          <label>
            <span>BV</span>
            <input
              class="data"
              type="number"
              step="0.1"
              value={selectedEvent.element?.plannedBaseValue ?? ''}
              oninput={onBvInput}
            />
          </label>
          <label>
            <span>GOE</span>
            <input
              class="data"
              type="number"
              step="0.25"
              value={selectedEvent.element?.plannedGOE ?? 0}
              oninput={onGoeInput}
            />
          </label>
          <label>
            <span>Start (s)</span>
            <input
              class="data"
              type="number"
              step="0.1"
              value={selectedEvent.time.startSec}
              oninput={onStartInput}
            />
          </label>
          <label class="wide">
            <span>Label</span>
            <input value={selectedEvent.label ?? ''} oninput={onLabelInput} />
          </label>
        </div>
        {#if rosterPicks.length}
          <div class="roster-picks">
            <span class="pick-label">From roster</span>
            <div class="pick-chips">
              {#each rosterPicks as code}
                <button type="button" class="pick data" onclick={() => pickRosterCode(code)}>{code}</button>
              {/each}
            </div>
          </div>
        {/if}
        {#if selectedEvent.entry}
          <div class="meta data">
            Entry {selectedEvent.entry.foot}/{selectedEvent.entry.edge} ·
            ({selectedEvent.entry.pos.x.toFixed(1)}, {selectedEvent.entry.pos.y.toFixed(1)})
          </div>
        {/if}
      </div>
    {:else}
      <div class="empty">Select a row, map marker, or timeline clip.</div>
    {/if}
  </div>

  {#if findings.length}
    <div class="findings">
      {#each findings as f, i (i)}
        <div class="finding {f.status.toLowerCase()}">{f.message}</div>
      {/each}
    </div>
  {/if}
</div>

<style>
  .protocol {
    overflow: hidden;
  }
  .bar {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 6px 12px;
    font-size: 9px;
    letter-spacing: 1.2px;
    text-transform: uppercase;
    color: var(--edge);
    border-bottom: 1px solid rgba(185, 215, 234, 0.4);
    flex: 0 0 auto;
  }
  .profile {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    max-width: 70%;
  }
  .ok {
    color: var(--success);
    font-weight: 500;
  }
  .bad {
    color: var(--fail);
    font-weight: 500;
  }
  .table-wrap {
    flex: 1 1 45%;
    min-height: 80px;
    overflow: auto;
  }
  table {
    width: 100%;
    border-collapse: collapse;
    font-size: clamp(9px, 2.2cqi, 11px);
  }
  th {
    position: sticky;
    top: 0;
    background: rgba(247, 251, 252, 0.85);
    backdrop-filter: blur(8px);
    text-align: left;
    font-weight: 500;
    color: var(--edge);
    font-size: 8px;
    letter-spacing: 0.8px;
    text-transform: uppercase;
    padding: 6px 8px;
    border-bottom: 1px solid rgba(185, 215, 234, 0.45);
  }
  td {
    padding: 5px 8px;
    border-bottom: 1px solid rgba(185, 215, 234, 0.3);
  }
  tr {
    cursor: pointer;
  }
  tr.sel td {
    background: rgba(118, 159, 205, 0.18);
  }
  tr:hover td {
    background: rgba(118, 159, 205, 0.08);
  }
  .code-cell {
    font-weight: 500;
  }
  .goe {
    color: var(--accent-slate);
  }
  .status {
    font-size: 8px;
    text-transform: uppercase;
    letter-spacing: 0.5px;
    color: var(--edge);
  }
  .detail {
    flex: 1 1 35%;
    min-height: 100px;
    display: flex;
    flex-direction: column;
    border-top: 1px solid rgba(185, 215, 234, 0.45);
    overflow: auto;
  }
  .detail-head {
    padding: 6px 12px;
    font-size: 8px;
    letter-spacing: 1.2px;
    text-transform: uppercase;
    color: var(--edge);
    flex: 0 0 auto;
  }
  .detail-body {
    padding: 0 12px 12px;
    flex: 1;
  }
  .hero {
    font-size: clamp(18px, 6cqi, 28px);
    font-weight: 500;
    line-height: 1.1;
  }
  .sub {
    font-size: 10px;
    color: var(--edge);
    margin: 4px 0 10px;
  }
  .fields {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 8px;
  }
  .fields label {
    display: flex;
    flex-direction: column;
    gap: 3px;
    font-size: 9px;
    color: var(--edge);
  }
  .fields label.wide {
    grid-column: 1 / -1;
  }
  .fields input {
    padding: 5px 7px;
    border: 1px solid rgba(185, 215, 234, 0.55);
    background: rgba(255, 255, 255, 0.35);
    border-radius: 3px;
    font-size: 11px;
  }
  .meta {
    margin-top: 10px;
    font-size: 10px;
    color: var(--edge);
  }
  .roster-picks {
    margin-top: 10px;
  }
  .pick-label {
    display: block;
    font-size: 8px;
    letter-spacing: 1px;
    text-transform: uppercase;
    color: var(--edge);
    margin-bottom: 6px;
  }
  .pick-chips {
    display: flex;
    flex-wrap: wrap;
    gap: 4px;
  }
  .pick {
    padding: 3px 7px;
    font-size: 9px;
    border: 1px solid rgba(185, 215, 234, 0.55);
    border-radius: 3px;
    background: rgba(255, 255, 255, 0.35);
    color: var(--ink);
    cursor: pointer;
  }
  .pick:hover {
    background: rgba(118, 159, 205, 0.2);
  }
  .empty {
    padding: 12px;
    font-size: 11px;
    color: var(--edge);
  }
  .findings {
    flex: 0 0 auto;
    max-height: 22%;
    overflow: auto;
    padding: 8px 12px 10px;
    font-size: 9px;
    color: var(--edge);
    border-top: 1px solid rgba(185, 215, 234, 0.35);
  }
  .finding.pass::before {
    content: '✓ ';
    color: var(--success);
  }
  .finding.fail::before {
    content: '✗ ';
    color: var(--fail);
  }
</style>
