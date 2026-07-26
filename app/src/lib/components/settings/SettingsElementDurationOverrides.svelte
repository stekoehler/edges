<script lang="ts">
  import SettingsCollapsibleSection from './SettingsCollapsibleSection.svelte'
  import DecimalStepper from '../design/DecimalStepper.svelte'
  import { elementDisplayName } from '../../engine/score'
  import {
    elementDurationOverrides,
    removeElementDurationOverride,
    setElementDurationOverride,
  } from '../../preferences/durationPrefs'
  import {
    defaultCatalogueElementCodeGroups,
    type CatalogueElementCategory,
    type CatalogueElementCodeGroup,
  } from '../../data/registry'
  import { createBlankProgram } from '../../package/programFactory'
  import type { ElementDurationOverrides } from '../../studio/durationConstants'
  import SettingsFieldGrid from './SettingsFieldGrid.svelte'
  import SettingsFieldRow from './SettingsFieldRow.svelte'
  import './settingsForm.css'

  const codeGroups = defaultCatalogueElementCodeGroups()
  const labelDoc = createBlankProgram()

  let overrides = $state<ElementDurationOverrides>({})
  let draftCategory = $state<CatalogueElementCategory>('jumps')
  let draftCode = $state(codeGroups[0]?.codes[0] ?? '')
  let draftDuration = $state(1.6)

  elementDurationOverrides.subscribe((v) => {
    overrides = v
  })

  const activeGroup = $derived(
    codeGroups.find((group) => group.id === draftCategory) ?? codeGroups[0],
  )
  const codesInCategory = $derived(activeGroup?.codes ?? [])

  $effect(() => {
    if (!codesInCategory.length) {
      draftCode = ''
      return
    }
    if (!codesInCategory.includes(draftCode)) {
      draftCode = codesInCategory[0]
    }
  })

  const overrideRows = $derived(
    Object.entries(overrides).sort(([a], [b]) => a.localeCompare(b)),
  )
  const overrideCount = $derived(overrideRows.length)
  const canAdd = $derived(Boolean(draftCode.trim()))

  function addOverride() {
    const code = draftCode.trim()
    if (!code) return
    setElementDurationOverride(code, draftDuration)
  }

  function optionLabel(code: string): string {
    const name = elementDisplayName(code, labelDoc)
    return name === code ? code : `${code} — ${name}`
  }

  function displayName(code: string): string {
    return optionLabel(code)
  }

  function categoryForCode(code: string, groups: CatalogueElementCodeGroup[]): string {
    for (const group of groups) {
      if (group.codes.includes(code)) return group.label
    }
    return 'Other'
  }
</script>

<SettingsCollapsibleSection
  title="Per-element overrides"
  badge={overrideCount > 0 ? String(overrideCount) : undefined}
  defaultExpanded={true}
>
  <p class="hint">
    Optional defaults for specific protocol codes (e.g. 3Lz, StSq3). Overrides the kind defaults above
    when placing new clips. Existing clips are unchanged.
  </p>

  <SettingsFieldGrid perRow={2}>
    <SettingsFieldRow label="Add override">
      <div class="add-inline">
      <select class="ui-select type-select" bind:value={draftCategory} aria-label="Element type">
        {#each codeGroups as group (group.id)}
          <option value={group.id}>{group.label}</option>
        {/each}
      </select>
      <select class="ui-select code-select" bind:value={draftCode} aria-label="Element code">
        {#each codesInCategory as code (code)}
          <option value={code}>{optionLabel(code)}</option>
        {/each}
      </select>
      <div class="add-duration">
        <DecimalStepper
          value={draftDuration}
          min={0.5}
          max={15}
          step={0.1}
          format={(n) => n.toFixed(1)}
          editable
          ariaLabel="Override duration for element code"
          onChange={(n) => (draftDuration = n)}
          onManualChange={(n) => (draftDuration = n)}
        />
      </div>
      <button
        type="button"
        class="settings-reset-btn add-override-btn"
        disabled={!canAdd}
        onclick={addOverride}
      >
        Add
      </button>
    </div>
    </SettingsFieldRow>
  </SettingsFieldGrid>

  {#if overrideRows.length}
    <ul class="override-list">
      {#each overrideRows as [code, durationSec] (code)}
        <li class="override-row">
          <div class="override-meta">
            <span class="override-type">{categoryForCode(code, codeGroups)}</span>
            <span class="override-label" title={displayName(code)}>{displayName(code)}</span>
          </div>
          <div class="override-stepper">
            <DecimalStepper
              value={durationSec}
              min={0.5}
              max={15}
              step={0.1}
              format={(n) => n.toFixed(1)}
              editable
              ariaLabel={`Duration override for ${code}`}
              onChange={(n) => setElementDurationOverride(code, n)}
              onManualChange={(n) => setElementDurationOverride(code, n)}
            />
          </div>
          <button
            type="button"
            class="remove-btn"
            aria-label={`Remove duration override for ${code}`}
            onclick={() => removeElementDurationOverride(code)}
          >
            ×
          </button>
        </li>
      {/each}
    </ul>
  {:else}
    <p class="empty">No per-element overrides — kind defaults apply.</p>
  {/if}
</SettingsCollapsibleSection>

<style>
  .hint,
  .empty {
    margin: 0 0 10px;
    font-size: var(--type-md);
    line-height: 1.45;
    color: var(--edge);
  }
  .empty {
    margin-top: 4px;
    margin-bottom: 0;
  }
  .add-inline {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
    min-width: 0;
  }
  .type-select {
    width: 7.5rem;
    flex-shrink: 0;
  }
  .code-select {
    flex: 1 1 12rem;
    min-width: 10rem;
    max-width: 18rem;
  }
  .add-duration {
    width: 6.25rem;
    flex-shrink: 0;
  }
  .add-duration :global(.decimal-stepper) {
    width: 100%;
  }
  .add-override-btn {
    height: var(--control-height-input);
    padding: 0 12px;
    flex-shrink: 0;
  }
  .override-list {
    list-style: none;
    margin: 10px 0 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 6px;
  }
  .override-row {
    display: grid;
    grid-template-columns: minmax(0, 1fr) 6.25rem 24px;
    gap: 8px;
    align-items: center;
  }
  .override-meta {
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 1px;
  }
  .override-type {
    font-size: var(--type-micro);
    letter-spacing: 0.4px;
    text-transform: uppercase;
    color: var(--edge);
  }
  .override-label {
    min-width: 0;
    font-size: var(--type-md);
    color: var(--ink);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .override-stepper {
    width: 6.25rem;
    min-width: 6.25rem;
  }
  .override-stepper :global(.decimal-stepper) {
    width: 100%;
  }
  .remove-btn {
    width: 24px;
    height: 24px;
    padding: 0;
    border: none;
    border-radius: var(--control-radius-inner);
    background: transparent;
    color: var(--edge);
    font-size: var(--type-xl);
    line-height: 1;
    cursor: pointer;
  }
  .remove-btn:hover {
    background: var(--surface-error);
    color: var(--status-error);
  }
</style>
