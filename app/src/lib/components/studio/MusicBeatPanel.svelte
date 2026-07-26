<script lang="ts">
  import { get } from 'svelte/store'
  import DecimalStepper from '../design/DecimalStepper.svelte'
  import { suggestBeatMap } from '../../music/beatDetect'
  import { defaultBeatMap } from '../../music/beatMap'
  import type { BeatMapEntry, MusicPhrase } from '../../music/types'
  import { snapDecimal } from '../../studio/decimalStep'
  import { formatNumber } from '../../studio/formatNumber'
  import { getLoadedAudioBytes, getLoadedAudioMime, program, updateProgram } from '../../store'

  type DraftBeatRow = BeatMapEntry & { _rowId: string }

  let beatRowSeq = 0
  function nextBeatRowId(): string {
    beatRowSeq += 1
    return `beat-row-${beatRowSeq}`
  }

  function toDraftRows(entries: BeatMapEntry[]): DraftBeatRow[] {
    return entries.map((entry) => ({ ...entry, _rowId: nextBeatRowId() }))
  }

  interface Props {
    open: boolean
    onClose: () => void
  }

  let { open, onClose }: Props = $props()

  let suggesting = $state(false)
  let draftBeatMap = $state<DraftBeatRow[]>([])
  let draftPhrases = $state<MusicPhrase[]>([])
  let trackDurationSec = $state(120)

  $effect(() => {
    if (!open) return
    const doc = get(program)
    trackDurationSec = doc?.music.durationSec ?? 120
    draftBeatMap = toDraftRows(doc?.music.beatMap ?? defaultBeatMap(trackDurationSec))
    draftPhrases = structuredClone(doc?.music.phrases ?? [])
  })

  function addBeatRow() {
    const last = draftBeatMap[draftBeatMap.length - 1]
    draftBeatMap = [
      ...draftBeatMap,
      {
        _rowId: nextBeatRowId(),
        atSec: last ? last.atSec + 30 : 0,
        bpm: last?.bpm ?? 120,
        beatsPerBar: last?.beatsPerBar ?? 4,
      },
    ]
  }

  function removeBeatRow(rowId: string) {
    if (draftBeatMap.length <= 1) return
    draftBeatMap = draftBeatMap.filter((row) => row._rowId !== rowId)
  }

  function updateBeatRow(rowId: string, patch: Partial<BeatMapEntry>) {
    draftBeatMap = draftBeatMap.map((row) =>
      row._rowId === rowId ? { ...row, ...patch } : row,
    )
  }

  function updatePhrase(id: string, patch: Partial<MusicPhrase>) {
    draftPhrases = draftPhrases.map((phrase) => (phrase.id === id ? { ...phrase, ...patch } : phrase))
  }

  function addPhrase() {
    const id = `ph${draftPhrases.length + 1}`
    draftPhrases = [...draftPhrases, { id, label: `Phrase ${draftPhrases.length + 1}`, startSec: 0 }]
  }

  function removePhrase(id: string) {
    draftPhrases = draftPhrases.filter((p) => p.id !== id)
  }

  function save() {
    const maxAt = Math.max(trackDurationSec, 0)
    updateProgram((doc) => ({
      ...doc,
      music: {
        ...doc.music,
        beatMap: draftBeatMap.map((e, i) => ({
          atSec: snapDecimal(Number(e.atSec), 0.1, 0, maxAt),
          bpm: snapDecimal(Number(e.bpm), 0.1, 1, 300),
          beatsPerBar: Math.round(snapDecimal(Number(e.beatsPerBar) || 4, 1, 1, 32)),
          ...(i === 0 && e.beatOffsetSec != null && Number.isFinite(Number(e.beatOffsetSec))
            ? { beatOffsetSec: snapDecimal(Number(e.beatOffsetSec), 0.001, 0, maxAt) }
            : {}),
        })),
        phrases: draftPhrases.map((p) => ({
          id: p.id,
          label: p.label,
          startSec: snapDecimal(Number(p.startSec), 0.1, 0, maxAt),
        })),
      },
    }))
    onClose()
  }

  async function onSuggest() {
    const doc = get(program)
    if (!doc) return
    const bytes = await getLoadedAudioBytes()
    if (!bytes) return
    suggesting = true
    try {
      draftBeatMap = toDraftRows(await suggestBeatMap(bytes, doc.music.durationSec, getLoadedAudioMime()))
    } finally {
      suggesting = false
    }
  }

  const formatSec = (value: number) => formatNumber(value, { minimumFractionDigits: 1, maximumFractionDigits: 1 })
  const formatBpm = (value: number) => formatNumber(value, { minimumFractionDigits: 1, maximumFractionDigits: 1 })
  const formatBeatOffset = (value: number) =>
    formatNumber(value, { minimumFractionDigits: 3, maximumFractionDigits: 3 })
</script>

{#if open}
  <!-- svelte-ignore a11y_click_events_have_key_events a11y_no_static_element_interactions -->
  <div class="backdrop" onclick={onClose}></div>
  <div
    class="panel overlay-shell material-shell-overlay"
    data-surface="overlay"
    role="dialog"
    aria-label="Music beat map editor"
  >
    <header>
      <h2>Music grid</h2>
      <button type="button" onclick={onClose}>Close</button>
    </header>

    <section>
      <div class="row-head">
        <h3>Beat map</h3>
        <button type="button" disabled={suggesting} onclick={onSuggest}>
          {suggesting ? 'Suggesting…' : 'Suggest beats'}
        </button>
        <button type="button" onclick={addBeatRow}>Add row</button>
      </div>
      <table>
        <thead>
          <tr>
            <th>At (s)</th>
            <th>BPM</th>
            <th>Beats/bar</th>
            <th>Beat 0 (s)</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {#each draftBeatMap as row (row._rowId)}
            <tr>
              <td class="stepper-cell">
                <DecimalStepper
                  value={row.atSec}
                  min={0}
                  max={trackDurationSec}
                  step={0.1}
                  editable
                  format={formatSec}
                  ariaLabel="Segment start seconds"
                  onChange={(v) => updateBeatRow(row._rowId, { atSec: v })}
                  onManualChange={(v) => updateBeatRow(row._rowId, { atSec: v })}
                />
              </td>
              <td class="stepper-cell">
                <DecimalStepper
                  value={row.bpm}
                  min={1}
                  max={300}
                  step={0.1}
                  editable
                  format={formatBpm}
                  ariaLabel="Beats per minute"
                  onChange={(v) => updateBeatRow(row._rowId, { bpm: v })}
                  onManualChange={(v) => updateBeatRow(row._rowId, { bpm: v })}
                />
              </td>
              <td class="stepper-cell stepper-cell--narrow">
                <DecimalStepper
                  value={row.beatsPerBar}
                  min={1}
                  max={32}
                  step={1}
                  editable
                  format={(v) => String(Math.round(v))}
                  ariaLabel="Beats per bar"
                  onChange={(v) => updateBeatRow(row._rowId, { beatsPerBar: Math.round(v) })}
                  onManualChange={(v) => updateBeatRow(row._rowId, { beatsPerBar: Math.round(v) })}
                />
              </td>
              <td class="stepper-cell">
                {#if draftBeatMap[0]?._rowId === row._rowId}
                  <DecimalStepper
                    value={row.beatOffsetSec ?? null}
                    min={0}
                    max={trackDurationSec}
                    step={0.001}
                    editable
                    emptyLabel="0"
                    format={formatBeatOffset}
                    ariaLabel="Beat zero offset seconds"
                    onChange={(v) => updateBeatRow(row._rowId, { beatOffsetSec: v })}
                    onManualChange={(v) => updateBeatRow(row._rowId, { beatOffsetSec: v })}
                    onClear={() => updateBeatRow(row._rowId, { beatOffsetSec: undefined })}
                  />
                {/if}
              </td>
              <td><button type="button" onclick={() => removeBeatRow(row._rowId)}>×</button></td>
            </tr>
          {/each}
        </tbody>
      </table>
    </section>

    <section>
      <div class="row-head">
        <h3>Phrases</h3>
        <button type="button" onclick={addPhrase}>Add phrase</button>
      </div>
      <table>
        <thead>
          <tr>
            <th>ID</th>
            <th>Label</th>
            <th>Start (s)</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {#each draftPhrases as phrase (phrase.id)}
            <tr>
              <td><input class="text-input" bind:value={phrase.id} /></td>
              <td><input class="text-input" bind:value={phrase.label} /></td>
              <td class="stepper-cell">
                <DecimalStepper
                  value={phrase.startSec}
                  min={0}
                  max={trackDurationSec}
                  step={0.1}
                  editable
                  format={formatSec}
                  ariaLabel="Phrase start seconds"
                  onChange={(v) => updatePhrase(phrase.id, { startSec: v })}
                  onManualChange={(v) => updatePhrase(phrase.id, { startSec: v })}
                />
              </td>
              <td><button type="button" onclick={() => removePhrase(phrase.id)}>×</button></td>
            </tr>
          {/each}
        </tbody>
      </table>
    </section>

    <footer>
      <button type="button" class="primary btn-affirm" onclick={save}>Save</button>
    </footer>
  </div>
{/if}

<style>
  .backdrop {
    position: fixed;
    inset: 0;
    background: var(--surface-overlay-dark);
    z-index: 1200;
  }
  .panel {
    position: fixed;
    top: 12%;
    left: 50%;
    transform: translateX(-50%);
    width: min(560px, 94vw);
    max-height: 76vh;
    overflow: auto;
    z-index: 1201;
    padding: 14px 16px;
  }
  header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 12px;
  }
  h2,
  h3 {
    margin: 0;
    font-size: var(--type-base);
    font-weight: 600;
  }
  h3 {
    font-size: var(--type-md);
    text-transform: uppercase;
    letter-spacing: 0.4px;
  }
  section {
    margin-bottom: 14px;
  }
  .row-head {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-bottom: 6px;
  }
  table {
    width: 100%;
    border-collapse: collapse;
    font-size: var(--type-md);
  }
  th,
  td {
    border-bottom: 1px solid var(--border-frost-medium);
    padding: 4px;
    text-align: left;
    vertical-align: middle;
  }
  .stepper-cell {
    min-width: 108px;
  }
  .stepper-cell--narrow {
    min-width: 84px;
  }
  .stepper-cell :global(.decimal-stepper) {
  }
  .text-input {
    width: 100%;
    border: 1px solid var(--border-frost-strong);
    background: var(--surface-input-frosted);
    padding: 5px 7px;
    font: inherit;
    font-size: var(--type-md);
    border-radius: var(--control-radius);
  }
  button {
    border: 1px solid var(--border-frost-strong);
    background: var(--surface-input-overlay);
    padding: 5px 10px;
    font-size: var(--type-md);
    font-family: inherit;
    border-radius: var(--control-radius);
    cursor: pointer;
  }
  footer {
    display: flex;
    justify-content: flex-end;
    margin-top: 8px;
  }
</style>
