<script lang="ts">
  import { get } from 'svelte/store'
  import { suggestBeatMap } from '../../music/beatDetect'
  import { defaultBeatMap } from '../../music/beatMap'
  import type { BeatMapEntry, MusicPhrase } from '../../music/types'
  import { getLoadedAudioBytes, getLoadedAudioMime, program, updateProgram } from '../../store'
  import { setStudioConfig, studioConfig } from '../../studio/studioConfig'

  interface Props {
    open: boolean
    onClose: () => void
  }

  let { open, onClose }: Props = $props()

  let suggesting = $state(false)
  let draftBeatMap = $state<BeatMapEntry[]>([])
  let draftPhrases = $state<MusicPhrase[]>([])

  $effect(() => {
    if (!open) return
    const doc = get(program)
    draftBeatMap = structuredClone(doc?.music.beatMap ?? defaultBeatMap(doc?.music.durationSec ?? 120))
    draftPhrases = structuredClone(doc?.music.phrases ?? [])
  })

  function addBeatRow() {
    const last = draftBeatMap[draftBeatMap.length - 1]
    draftBeatMap = [
      ...draftBeatMap,
      { atSec: last ? last.atSec + 30 : 0, bpm: last?.bpm ?? 120, beatsPerBar: last?.beatsPerBar ?? 4 },
    ]
  }

  function removeBeatRow(idx: number) {
    if (draftBeatMap.length <= 1) return
    draftBeatMap = draftBeatMap.filter((_, i) => i !== idx)
  }

  function addPhrase() {
    const id = `ph${draftPhrases.length + 1}`
    draftPhrases = [...draftPhrases, { id, label: `Phrase ${draftPhrases.length + 1}`, startSec: 0 }]
  }

  function removePhrase(id: string) {
    draftPhrases = draftPhrases.filter((p) => p.id !== id)
  }

  function save() {
    updateProgram((doc) => ({
      ...doc,
      music: {
        ...doc.music,
        beatMap: draftBeatMap.map((e) => ({
          atSec: Number(e.atSec),
          bpm: Number(e.bpm),
          beatsPerBar: Number(e.beatsPerBar) || 4,
        })),
        phrases: draftPhrases.map((p) => ({
          id: p.id,
          label: p.label,
          startSec: Number(p.startSec),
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
      draftBeatMap = await suggestBeatMap(bytes, doc.music.durationSec, getLoadedAudioMime())
    } finally {
      suggesting = false
    }
  }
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
            <th></th>
          </tr>
        </thead>
        <tbody>
          {#each draftBeatMap as row, idx (idx)}
            <tr>
              <td><input type="number" step="0.1" min="0" bind:value={row.atSec} /></td>
              <td><input type="number" step="0.1" min="1" bind:value={row.bpm} /></td>
              <td><input type="number" step="1" min="1" bind:value={row.beatsPerBar} /></td>
              <td><button type="button" onclick={() => removeBeatRow(idx)}>×</button></td>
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
              <td><input bind:value={phrase.id} /></td>
              <td><input bind:value={phrase.label} /></td>
              <td><input type="number" step="0.1" min="0" bind:value={phrase.startSec} /></td>
              <td><button type="button" onclick={() => removePhrase(phrase.id)}>×</button></td>
            </tr>
          {/each}
        </tbody>
      </table>
    </section>

    <label class="snap">
      <input
        type="checkbox"
        checked={$studioConfig.showBeatGrid}
        onchange={(e) =>
          setStudioConfig({ showBeatGrid: (e.currentTarget as HTMLInputElement).checked })}
      />
      Show beat grid on music lane
    </label>

    <label class="snap">
      <input
        type="checkbox"
        checked={$studioConfig.snapToBeat}
        onchange={(e) =>
          setStudioConfig({ snapToBeat: (e.currentTarget as HTMLInputElement).checked })}
      />
      Snap placements to beat
    </label>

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
    width: min(520px, 92vw);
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
    font-size: 13px;
    font-weight: 600;
  }
  h3 {
    font-size: 11px;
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
    font-size: 11px;
  }
  th,
  td {
    border-bottom: 1px solid var(--border-frost-medium);
    padding: 4px;
    text-align: left;
  }
  input {
    width: 100%;
    border: 1px solid var(--border-frost-strong);
    background: var(--surface-input-frosted);
    padding: 4px 6px;
    font: inherit;
    font-size: 11px;
    border-radius: var(--control-radius);
  }
  button {
    border: 1px solid var(--border-frost-strong);
    background: var(--surface-input-overlay);
    padding: 5px 10px;
    font-size: 11px;
    font-family: inherit;
    border-radius: var(--control-radius);
    cursor: pointer;
  }
  .primary {
    /* uses .btn-affirm from app.css */
  }
  footer {
    display: flex;
    justify-content: flex-end;
    margin-top: 8px;
  }
  .snap {
    display: flex;
    align-items: center;
    gap: 6px;
    font-size: 11px;
    margin-bottom: 8px;
  }
</style>
