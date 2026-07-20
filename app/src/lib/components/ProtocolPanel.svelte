<script lang="ts">
  import { checkCompliance, isCompliant } from '../engine/compliance'
  import { elementValue, elementDisplayName } from '../engine/score'
  import { childChoreoMovesForSequence } from '../engine/choreoSequence'
  import { childTurnsForSequence, turnCodeFromEvent } from '../engine/stepSequence'
  import { eventDisplayLabel } from '../data/expressions'
  import { formatDecimal, parseDecimalInput } from '../studio/formatNumber'
  import { programContextStatus, rulesetModeForDocument } from '../studio/rulesetResolver'
  import { turnDisplayName } from '../studio/turnDisplay'
  import {
    activeChapter,
    athleteProfile,
    beginPlaceExistingEvent,
    restorePlanItem,
    selectedId,
    updateElement,
    updateEvent,
    updateTurnCode,
  } from '../store'
  import { eventIsPlaced } from '../studio/placement'
  import { filterEventsByChapter } from '../studio/chapters'
  import { candidatesForSlot } from '../studio/rosterCandidates'
  import OptimizerAdvisor from './studio/OptimizerAdvisor.svelte'
  import CollapsibleSection from './studio/CollapsibleSection.svelte'
  import ScoreForecast from './studio/ScoreForecast.svelte'
  import type { SlotProposal } from '../engine/optimizerPropose'
  import type { ProgramDocument, ProgramEvent } from '../types'

  interface Props {
    doc: ProgramDocument
    selected?: string | null
    onSelect?: (id: string) => void
  }

  let { doc, selected = null, onSelect }: Props = $props()

  let chapterFilter = $state<import('../types').ProgramChapter | null>(null)
  activeChapter.subscribe((v) => {
    chapterFilter = v
  })

  const profileId = $derived(doc.ruleset?.id ?? '—')
  const rulesetCtx = $derived(programContextStatus(doc))
  const rulesetWarning = $derived.by(() => {
    if (rulesetModeForDocument(doc) !== 'auto') return null
    const { axes, resolvedId, matchCount, profileFound } = rulesetCtx
    if (matchCount === 0) {
      const segHint = axes.category === 'basic-novice' || axes.category === 'intermediate-novice'
        ? ' (FS only — switch to Free)'
        : ''
      return `No requirements profile for ${axes.discipline} · ${axes.segment} · ${axes.category} · ${axes.gender} (${axes.season})${segHint}. Set skater level on Athlete tab or switch to manual profile pick.`
    }
    if (!resolvedId) {
      return 'Ruleset not resolved — compliance checks may be incomplete. Set skater level on Athlete tab.'
    }
    if (!profileFound) {
      return `Profile ${resolvedId} is not registered in manifest — add data/profiles/ and manifest.json entry.`
    }
    return null
  })
  const findings = $derived(checkCompliance(doc))
  const compliant = $derived(isCompliant(findings))
  const failCount = $derived(findings.filter((f) => f.status === 'FAIL').length)

  const elementEvents = $derived(
    filterEventsByChapter(
      doc.events
        .filter((e) => e.kind === 'element' && e.element)
        .sort((a, b) => a.time.startSec - b.time.startSec),
      chapterFilter,
    ),
  )

  const planItems = $derived(doc.protocolPlan?.items ?? [])

  type ProtocolRow =
    | {
        kind: 'element'
        id: string
        num: number
        pass: number | null
        code: string
        element: string
        bv: number
        goe: number | undefined
        status: string
        placed: boolean
        turnCount: number
      }
    | {
        kind: 'turn'
        id: string
        parentId: string
        code: string
        label: string
        status: string
        placed: boolean
      }
    | {
        kind: 'choreo_move'
        id: string
        parentId: string
        code: string
        label: string
        status: string
        placed: boolean
      }

  const rows = $derived.by((): ProtocolRow[] => {
    let jp = 0
    const out: ProtocolRow[] = []
    elementEvents.forEach((e, i) => {
      const isJump = e.element!.type?.includes('jump')
      const pass = isJump ? ++jp : null
      const bv = e.element!.plannedBaseValue ?? elementValue(e.element!.code, doc) ?? 0
      const goe = e.element!.plannedGOE
      const stepChildren =
        e.element?.type === 'step_sequence' ? childTurnsForSequence(doc.events, e.id) : []
      const choreoChildren =
        e.element?.type === 'choreo_sequence' ? childChoreoMovesForSequence(doc.events, e.id) : []
      let elementLabel = elementDisplayName(e.element!.code, doc)
      if (stepChildren.length > 0) {
        elementLabel = `${elementLabel} · ${stepChildren.length} turns`
      } else if (choreoChildren.length > 0) {
        elementLabel = `${elementLabel} · ${choreoChildren.length} moves`
      }
      out.push({
        kind: 'element',
        id: e.id,
        num: i + 1,
        pass,
        code: e.element!.code,
        element: elementLabel,
        bv,
        goe,
        status: eventIsPlaced(e) ? 'placed' : 'unplaced',
        placed: eventIsPlaced(e),
        turnCount: stepChildren.length,
      })
      for (const child of stepChildren) {
        const code = turnCodeFromEvent(child)
        out.push({
          kind: 'turn',
          id: child.id,
          parentId: e.id,
          code,
          label: turnDisplayName(code),
          status: eventIsPlaced(child) ? 'placed' : 'unplaced',
          placed: eventIsPlaced(child),
        })
      }
      for (const child of choreoChildren) {
        const label = eventDisplayLabel(child)
        out.push({
          kind: 'choreo_move',
          id: child.id,
          parentId: e.id,
          code: child.expressionId ?? label,
          label,
          status: eventIsPlaced(child) ? 'placed' : 'unplaced',
          placed: eventIsPlaced(child),
        })
      }
    })
    return out
  })

  function formatGoeCell(goe: number | undefined): string {
    if (goe == null) return '—'
    return `${goe >= 0 ? '+' : ''}${formatDecimal(goe)}`
  }

  function formatPassCell(pass: number | null): string {
    if (pass == null) return '—'
    return `P${pass}`
  }

  const selectedEvent = $derived(
    (selected ? doc.events.find((e) => e.id === selected) : null) ?? null,
  ) as ProgramEvent | null

  const selectedElement = $derived(
    selectedEvent?.kind === 'element' && selectedEvent.element ? selectedEvent : null,
  )

  function selectRow(id: string) {
    selectedId.set(id)
    onSelect?.(id)
  }

  let roster = $state<import('../types-athlete').AthleteProfile | null>(null)
  athleteProfile.subscribe((v) => {
    roster = v
  })

  const rosterPicks = $derived.by(() => {
    if (!roster || !selectedElement?.element) return []
    return candidatesForSlot(roster, selectedElement)
  })

  function pickRosterCode(code: string) {
    if (!selectedElement?.element) return
    updateElement(selectedElement.id, { code })
  }

  function applyProposal(proposal: SlotProposal) {
    if (proposal.turnSwap) {
      updateTurnCode(proposal.turnSwap.turnEventId, proposal.turnSwap.toCode)
      return
    }
    if (!selectedElement?.element) return
    updateElement(selectedElement.id, { code: proposal.code })
  }

  function formatElementKind(e: ProgramEvent): string {
    if (e.element?.code) return elementDisplayName(e.element.code, doc)
    return e.label ?? e.kind
  }

  function onCodeInput(e: Event) {
    if (!selectedEvent?.element) return
    updateElement(selectedEvent.id, { code: (e.target as HTMLInputElement).value })
  }

  function onGoeInput(e: Event) {
    if (!selectedEvent?.element) return
    const raw = (e.target as HTMLInputElement).value.trim()
    if (raw === '') {
      updateElement(selectedEvent.id, { plannedGOE: undefined })
      return
    }
    const v = parseDecimalInput(raw)
    updateElement(selectedEvent.id, { plannedGOE: v != null && Number.isFinite(v) ? v : undefined })
  }

  function onBvInput(e: Event) {
    if (!selectedEvent?.element) return
    const v = parseDecimalInput((e.target as HTMLInputElement).value)
    if (v == null || !Number.isFinite(v)) return
    updateElement(selectedEvent.id, { plannedBaseValue: v })
  }

  function onLabelInput(e: Event) {
    if (!selectedEvent) return
    updateEvent(selectedEvent.id, { label: (e.target as HTMLInputElement).value })
  }

  function onStartInput(e: Event) {
    if (!selectedEvent) return
    const v = parseDecimalInput((e.target as HTMLInputElement).value)
    if (v == null || !Number.isFinite(v)) return
    updateEvent(selectedEvent.id, { time: { ...selectedEvent.time, startSec: v } })
  }

  function fmtScore(n: number | undefined | null): string {
    if (n == null || !Number.isFinite(n)) return ''
    return formatDecimal(n)
  }

  function fmtGoe(n: number | undefined | null): string {
    if (n == null || !Number.isFinite(n)) return ''
    return formatDecimal(n)
  }

  function fmtSec(n: number | undefined | null): string {
    if (n == null || !Number.isFinite(n)) return ''
    return formatDecimal(n, 1)
  }

  const selectedPlaced = $derived(selectedElement ? eventIsPlaced(selectedElement) : false)

  function placeSelectedOnIce() {
    if (!selectedElement) return
    beginPlaceExistingEvent(selectedElement.id)
  }

  const selectedTurnChildren = $derived(
    selectedElement?.element?.type === 'step_sequence'
      ? childTurnsForSequence(doc.events, selectedElement.id)
      : [],
  )

  const selectedChoreoChildren = $derived(
    selectedElement?.element?.type === 'choreo_sequence'
      ? childChoreoMovesForSequence(doc.events, selectedElement.id)
      : [],
  )

  const derivedStepSequence = $derived(selectedTurnChildren.length > 0)
  const derivedChoreoSequence = $derived(selectedChoreoChildren.length > 0)
  const derivedSequence = $derived(derivedStepSequence || derivedChoreoSequence)

  function displayRulesetId(id: string, maxLen = 36): string {
    if (id.length <= maxLen) return id
    const segments = id.split('.')
    let out = ''
    for (const seg of segments) {
      const next = out ? `${out}.${seg}` : seg
      if (next.length > maxLen) break
      out = next
    }
    if (out && out.length < id.length) return `${out}…`
    return `${id.slice(0, maxLen)}…`
  }
</script>

<div class="protocol pane-fill">
  <div class="bar">
    <span class="profile data" title={profileId}>{displayRulesetId(profileId)}</span>
    {#if chapterFilter}
      <span class="chapter-view">Chapter · {chapterFilter.label}</span>
    {/if}
  </div>

  {#if rulesetWarning}
    <p class="ruleset-warn" role="status">{rulesetWarning}</p>
  {/if}

  <div class="table-wrap">
    <table>
      <thead>
        <tr>
          <th class="num-col">#</th>
          <th class="num-col">Pass</th>
          <th>Code</th>
          <th>Element</th>
          <th class="num-col">BV</th>
          <th class="num-col">GOE</th>
          <th>Status</th>
        </tr>
      </thead>
      <tbody>
        {#each rows as row (`${row.kind}-${row.id}`)}
          {#if row.kind === 'element'}
          <tr
            class:sel={selected === row.id}
            class:jump-row={row.pass != null}
            class:stsq-row={row.turnCount > 0}
            onclick={() => selectRow(row.id)}
            onkeydown={(e) => e.key === 'Enter' && selectRow(row.id)}
            role="button"
            tabindex="0"
          >
            <td class="data num-col">{row.num}</td>
            <td class="data pass-cell num-col">{formatPassCell(row.pass)}</td>
            <td class="data code-cell">{row.code}</td>
            <td>
              {row.element}
              {#if row.turnCount > 0}
                <span class="turn-count data">· {row.turnCount} turns</span>
              {/if}
            </td>
            <td class="data num-col">{formatDecimal(row.bv)}</td>
            <td class="data goe num-col" class:unset={row.goe == null}>{formatGoeCell(row.goe)}</td>
            <td class="status" class:unplaced={!row.placed}>{row.status}</td>
          </tr>
          {:else}
          <tr
            class="turn-row"
            class:sel={selected === row.id}
            onclick={() => selectRow(row.id)}
            onkeydown={(e) => e.key === 'Enter' && selectRow(row.id)}
            role="button"
            tabindex="0"
          >
            <td class="data nested">↳</td>
            <td class="data pass-cell">—</td>
            <td class="data code-cell nested">{row.code}</td>
            <td class="nested">{row.label}</td>
            <td class="data">—</td>
            <td class="data goe unset">—</td>
            <td class="status" class:unplaced={!row.placed}>{row.status}</td>
          </tr>
          {/if}
        {/each}
        {#each planItems as item (item.id)}
          <tr class="plan-row">
            <td class="data">—</td>
            <td class="data pass-cell">—</td>
            <td class="data code-cell">{item.code}</td>
            <td>Off program</td>
            <td class="data">—</td>
            <td class="data goe unset">—</td>
            <td class="status plan">
              <button type="button" class="restore-btn" onclick={() => restorePlanItem(item.id)}>
                Add back
              </button>
            </td>
          </tr>
        {/each}
      </tbody>
    </table>
  </div>

  <div class="detail">
    <div class="detail-head label-section">Selected element</div>
    {#if selectedEvent}
      <div class="detail-body">
        <div class="hero data">{selectedEvent.element?.code ?? selectedEvent.label ?? selectedEvent.kind}</div>
        <div class="sub">
          {#if selectedElement}
            {formatElementKind(selectedElement)} · {selectedElement.kind}
          {:else}
            {selectedEvent.kind}
          {/if}
          {#if selectedElement && !selectedPlaced}
            · <span class="unplaced-tag">not on ice</span>
          {/if}
        </div>
        {#if selectedElement && !selectedPlaced}
          <button type="button" class="place-btn" onclick={placeSelectedOnIce}>Place on ice…</button>
        {/if}
        {#if selectedElement}
        <div class="fields">
          <label>
            <span>Code</span>
            {#if derivedSequence}
              <span class="derived-code data">{selectedEvent.element?.code ?? ''}</span>
              <span class="derived-hint">
                {derivedStepSequence ? 'Derived from linked turns' : 'Derived from linked moves'}
              </span>
            {:else}
              <input class="data" value={selectedEvent.element?.code ?? ''} oninput={onCodeInput} />
            {/if}
          </label>
          <label>
            <span>BV</span>
            {#if derivedSequence}
              <span class="derived-code data">{formatDecimal(selectedEvent.element?.plannedBaseValue ?? elementValue(selectedEvent.element?.code ?? '', doc) ?? 0)}</span>
            {:else}
              <input
                class="data"
                type="text"
                inputmode="decimal"
                value={fmtScore(
                  selectedEvent.element?.plannedBaseValue ??
                    elementValue(selectedEvent.element?.code ?? '', doc),
                )}
                oninput={onBvInput}
              />
            {/if}
          </label>
          <label>
            <span>GOE</span>
            <input
              class="data"
              type="text"
              inputmode="decimal"
              placeholder="—"
              value={fmtGoe(selectedEvent.element?.plannedGOE)}
              oninput={onGoeInput}
            />
          </label>
          <label>
            <span>Start (s)</span>
            {#if derivedSequence}
              <span class="derived-code data">{selectedEvent.time.startSec}</span>
            {:else}
              <input
                class="data"
                type="text"
                inputmode="decimal"
                value={fmtSec(selectedEvent.time.startSec)}
                oninput={onStartInput}
              />
            {/if}
          </label>
          <label class="wide">
            <span>Label</span>
            <input value={selectedEvent.label ?? ''} oninput={onLabelInput} />
          </label>
        </div>
        {#if rosterPicks.length && !derivedSequence}
          <div class="roster-picks">
            <span class="pick-label label-section">From roster</span>
            <div class="pick-chips">
              {#each rosterPicks as code}
                <button type="button" class="pick data" onclick={() => pickRosterCode(code)}>{code}</button>
              {/each}
            </div>
          </div>
        {/if}
        {#if selectedTurnChildren.length}
          <div class="turn-list">
            <div class="turn-list-head">
              <span>Turns ({selectedTurnChildren.length})</span>
              <span class="derived-hint inline">Level auto-updates on edit</span>
            </div>
            <ol class="turn-ol data">
              {#each selectedTurnChildren as turn, i (turn.id)}
                <li>
                  <button type="button" class="turn-pick" onclick={() => selectRow(turn.id)}>
                    {i + 1}. {turnCodeFromEvent(turn)}
                  </button>
                </li>
              {/each}
            </ol>
          </div>
        {/if}
        {/if}
        {#if selectedEvent.entry}
          <div class="meta data">
            Entry {selectedEvent.entry.foot}/{selectedEvent.entry.edge} ·
            ({selectedEvent.entry.pos.x.toFixed(1)}, {selectedEvent.entry.pos.y.toFixed(1)})
          </div>
        {/if}
      </div>
    {:else}
      <div class="empty">Click a protocol row to inspect and get optimizer suggestions.</div>
    {/if}
  </div>

  <div class="lower-sections">
    <CollapsibleSection title="Score forecast" expanded={true}>
      <ScoreForecast doc={doc} profile={roster} />
    </CollapsibleSection>

    <CollapsibleSection title="Optimizer advisor" expanded={false}>
      <OptimizerAdvisor
        embedded
        doc={doc}
        profile={roster}
        selectedEvent={selectedEvent}
        onApply={applyProposal}
      />
    </CollapsibleSection>

    <CollapsibleSection
      title="Compliance"
      expanded={false}
      badge={compliant ? 'Compliant' : `${failCount} issue${failCount === 1 ? '' : 's'}`}
      badgeTone={compliant ? 'ok' : 'warn'}
    >
      {#if findings.length}
        <ul class="compliance-list">
          {#each findings as f, i (i)}
            <li class="finding {f.status.toLowerCase()}">{f.message}</li>
          {/each}
        </ul>
      {:else}
        <p class="compliance-empty">No compliance checks for this program.</p>
      {/if}
    </CollapsibleSection>
  </div>
</div>

<style>
  .protocol {
    overflow: hidden;
    min-width: 0;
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
    max-width: 50%;
  }
  .chapter-view {
    color: var(--accent-coral);
    font-weight: 500;
    letter-spacing: 0.6px;
    text-transform: none;
    font-size: 9px;
  }
  .ruleset-warn {
    margin: 0;
    padding: 8px 12px;
    font-size: 10px;
    line-height: 1.35;
    color: var(--accent-coral, #cc584a);
    background: rgba(204, 88, 74, 0.06);
    border-bottom: 1px solid rgba(204, 88, 74, 0.25);
    flex: 0 0 auto;
  }
  .table-wrap {
    flex: 1 1 0;
    min-height: 72px;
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
  th.num-col,
  td.num-col {
    text-align: center;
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
  .goe.unset {
    color: var(--edge);
  }
  .pass-cell {
    font-size: 8px;
    letter-spacing: 0.4px;
    color: var(--edge);
  }
  tr.jump-row td.pass-cell {
    color: var(--ink);
    font-weight: 500;
  }
  tr.turn-row td {
    font-size: 9px;
    color: var(--edge);
    background: rgba(90, 107, 138, 0.04);
  }
  tr.turn-row.sel td {
    background: rgba(118, 159, 205, 0.14);
  }
  td.nested {
    padding-left: 14px;
  }
  .turn-count {
    font-size: 8px;
    color: var(--edge);
    font-weight: 400;
  }
  .turn-list {
    margin-top: 10px;
    padding-top: 8px;
    border-top: 1px solid rgba(185, 215, 234, 0.35);
  }
  .turn-list-head {
    display: flex;
    justify-content: space-between;
    align-items: center;
    font-size: 8px;
    letter-spacing: 1px;
    text-transform: uppercase;
    color: var(--edge);
    margin-bottom: 6px;
  }
  .derived-code {
    display: block;
    padding: 5px 7px;
    font-size: 11px;
    font-weight: 500;
    color: var(--ink);
    overflow-wrap: anywhere;
  }
  .derived-hint {
    font-size: 8px;
    color: var(--edge);
    text-transform: none;
    letter-spacing: 0;
    font-weight: 400;
  }
  .derived-hint.inline {
    text-transform: none;
    letter-spacing: 0;
  }
  .refresh-btn {
    border: 1px solid rgba(185, 215, 234, 0.55);
    background: rgba(255, 255, 255, 0.35);
    border-radius: 3px;
    padding: 2px 6px;
    font-size: 8px;
    color: var(--ink);
    cursor: pointer;
    text-transform: none;
    letter-spacing: 0;
  }
  .refresh-btn:hover {
    background: rgba(118, 159, 205, 0.18);
  }
  .turn-ol {
    margin: 0;
    padding-left: 18px;
    font-size: 10px;
  }
  .turn-pick {
    border: none;
    background: none;
    padding: 0;
    color: var(--ink);
    cursor: pointer;
    font: inherit;
  }
  .turn-pick:hover {
    color: var(--accent-slate);
    text-decoration: underline;
  }
  .status {
    font-size: 8px;
    text-transform: uppercase;
    letter-spacing: 0.5px;
    color: var(--edge);
  }
  .status.unplaced {
    color: var(--accent-coral);
    font-weight: 500;
  }
  tr.plan-row {
    opacity: 0.82;
    background: rgba(90, 107, 138, 0.06);
  }
  .restore-btn {
    border: 1px solid rgba(185, 215, 234, 0.55);
    background: rgba(255, 255, 255, 0.5);
    border-radius: 4px;
    padding: 2px 6px;
    font-size: 8px;
    font-weight: 500;
    color: var(--ink);
    cursor: pointer;
    text-transform: none;
    letter-spacing: 0;
  }
  .restore-btn:hover {
    background: rgba(118, 159, 205, 0.18);
  }
  .unplaced-tag {
    color: var(--accent-coral);
    font-weight: 500;
  }
  .place-btn {
    display: block;
    width: 100%;
    margin-bottom: 10px;
    padding: 7px 10px;
    border: 1px solid rgba(118, 159, 205, 0.65);
    border-radius: 6px;
    background: rgba(118, 159, 205, 0.2);
    font-size: 10px;
    font-weight: 500;
    color: var(--ink);
    cursor: pointer;
  }
  .place-btn:hover {
    background: rgba(118, 159, 205, 0.32);
  }
  .detail {
    flex: 0 1 auto;
    max-height: min(36cqi, 280px);
    min-height: 0;
    min-width: 0;
    display: flex;
    flex-direction: column;
    border-top: 1px solid rgba(185, 215, 234, 0.45);
    overflow: auto;
  }
  .lower-sections {
    flex: 1 1 0;
    min-height: 96px;
    min-width: 0;
    overflow-y: auto;
    overflow-x: hidden;
    background: rgba(255, 255, 255, 0.08);
  }
  .compliance-list {
    list-style: none;
    margin: 0;
    padding: 0;
    font-size: 10px;
    color: var(--edge);
  }
  .compliance-list .finding {
    padding: 4px 0;
    line-height: 1.35;
    border-bottom: 0.5px solid rgba(185, 215, 234, 0.25);
  }
  .compliance-list .finding:last-child {
    border-bottom: none;
  }
  .compliance-list .finding.pass::before {
    content: '✓ ';
    color: var(--success);
  }
  .compliance-list .finding.fail::before {
    content: '✗ ';
    color: var(--fail);
  }
  .compliance-empty {
    margin: 0;
    font-size: 10px;
    color: var(--edge);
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
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 8px;
    min-width: 0;
  }
  .fields label {
    display: flex;
    flex-direction: column;
    gap: 3px;
    font-size: 9px;
    color: var(--edge);
    min-width: 0;
  }
  .fields label.wide {
    grid-column: 1 / -1;
  }
  .fields input {
    width: 100%;
    min-width: 0;
    max-width: 100%;
    box-sizing: border-box;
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
</style>
