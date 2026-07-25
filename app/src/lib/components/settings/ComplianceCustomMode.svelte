<script lang="ts">
  import {
    applyCustomProfileToProgram,
    deleteCustomProfileTemplate,
    duplicateCustomProfileTemplate,
    listCustomProfileTemplates,
    newCustomProfileTemplate,
    saveCustomProfileTemplate,
  } from '../../compliance/customProfiles'
  import {
    defaultConstraint,
    FORBIDDEN_ELEMENT_TYPES,
    OVERLAY_CONSTRAINT_KINDS,
  } from '../../compliance/constraintKinds'
  import { program } from '../../store'
  import type {
    ComplianceConstraint,
    ComplianceConstraintKind,
    ComplianceOverlay,
  } from '../../types'
  import SettingsSection from './SettingsSection.svelte'
  import ConfirmDialog from '../studio/ConfirmDialog.svelte'
  import './settingsForm.css'

  let prefsTick = $state(0)
  let selectedId = $state('')
  let listOnly = $state(false)
  let deleteConfirmOpen = $state(false)
  let doc = $state<import('../../types').ProgramDocument | null>(null)

  program.subscribe((v) => {
    doc = v
  })

  const templates = $derived.by(() => {
    prefsTick
    return listCustomProfileTemplates()
  })

  const selected = $derived(templates.find((t) => t.id === selectedId) ?? null)
  const programOverlayId = $derived(doc?.ruleset?.overlay?.id ?? null)

  $effect(() => {
    if (!selectedId && templates.length) {
      selectedId = templates[0].id
    }
    if (selectedId && !templates.some((t) => t.id === selectedId) && templates.length) {
      selectedId = templates[0].id
    }
  })

  function refreshPrefs() {
    prefsTick++
  }

  function selectTemplate(id: string) {
    selectedId = id
    if (typeof window !== 'undefined' && window.matchMedia('(max-width: 32rem)').matches) {
      listOnly = true
    }
  }

  function persist(overlay: ComplianceOverlay) {
    if (!overlay.label.trim()) return
    if (!overlay.constraints.length) return
    saveCustomProfileTemplate(overlay)
    refreshPrefs()
  }

  function onNew() {
    const created = newCustomProfileTemplate()
    created.constraints = [defaultConstraint('spin.noFeatures')]
    saveCustomProfileTemplate(created)
    refreshPrefs()
    selectTemplate(created.id)
  }

  function onDuplicate() {
    if (!selected) return
    const copy = duplicateCustomProfileTemplate(selected)
    refreshPrefs()
    selectTemplate(copy.id)
  }

  function onDeleteClick() {
    if (!selected) return
    deleteConfirmOpen = true
  }

  function cancelDelete() {
    deleteConfirmOpen = false
  }

  function confirmDelete() {
    if (!selected) return
    const id = selected.id
    deleteCustomProfileTemplate(id)
    refreshPrefs()
    if (selectedId === id) selectedId = ''
    deleteConfirmOpen = false
  }

  function onApply() {
    if (!selected) return
    persist(selected)
    applyCustomProfileToProgram(selected)
  }

  function updateSelected(mutator: (overlay: ComplianceOverlay) => ComplianceOverlay) {
    if (!selected) return
    const next = mutator(structuredClone(selected))
    persist(next)
  }

  function addConstraint(kind: ComplianceConstraintKind) {
    updateSelected((o) => ({
      ...o,
      constraints: [...o.constraints, defaultConstraint(kind)],
    }))
  }

  function removeConstraint(index: number) {
    updateSelected((o) => ({
      ...o,
      constraints: o.constraints.filter((_, i) => i !== index),
    }))
  }

  function updateConstraint(index: number, constraint: ComplianceConstraint) {
    updateSelected((o) => ({
      ...o,
      constraints: o.constraints.map((c, i) => (i === index ? constraint : c)),
    }))
  }

  function toggleForbiddenType(index: number, typeId: string, checked: boolean) {
    const c = selected?.constraints[index]
    if (!c || c.kind !== 'element.forbiddenTypes') return
    const types = new Set(c.types)
    if (checked) types.add(typeId)
    else types.delete(typeId)
    updateConstraint(index, { ...c, types: [...types] })
  }

  function constraintSummary(c: ComplianceConstraint): string {
    switch (c.kind) {
      case 'spin.noFeatures':
        return 'No spin features'
      case 'element.forbiddenTypes':
        return `Ban: ${c.types.join(', ')}`
      case 'jump.maxRevolution':
        return `Max ${c.max} rev per leg`
      default: {
        const _x: never = c
        return String(_x)
      }
    }
  }
</script>

<div class="custom-profiles" class:list-only={listOnly}>
  <div class="master" class:hidden={listOnly}>
    <SettingsSection title="Library">
      <p class="lead">
        Custom profiles are partial rule sets that stack on the ISU base profile. Edit here; attach on the
        Program tab.
      </p>
      <div class="settings-actions">
        <button type="button" class="settings-reset-btn" onclick={onNew}>New profile</button>
      </div>
      {#if templates.length}
        <ul class="template-list" role="listbox" aria-label="Custom profiles">
          {#each templates as t (t.id)}
            <li>
              <button
                type="button"
                class="template-item"
                class:active={t.id === selectedId}
                onclick={() => selectTemplate(t.id)}
              >
                <span class="template-label">{t.label}</span>
                <span class="constraint-count">{t.constraints.length} rule{t.constraints.length === 1 ? '' : 's'}</span>
                {#if programOverlayId === t.id}
                  <span class="attached-badge">on program</span>
                {/if}
              </button>
            </li>
          {/each}
        </ul>
      {:else}
        <p class="empty-list">No custom profiles yet — create one to get started.</p>
      {/if}
    </SettingsSection>
  </div>

  {#if selected}
    <div class="detail">
      <div class="detail-header">
        {#if listOnly}
          <button type="button" class="back-btn" onclick={() => (listOnly = false)}>← Library</button>
        {/if}
        <label class="name-field">
          <span class="filter-label">Name</span>
          <input
            class="ui-input"
            value={selected.label}
            oninput={(e) =>
              updateSelected((o) => ({ ...o, label: (e.target as HTMLInputElement).value }))}
          />
        </label>
      </div>

      <SettingsSection title="Rules">
        <div class="kind-chips" role="group" aria-label="Add constraint">
          {#each OVERLAY_CONSTRAINT_KINDS as def (def.kind)}
            <button type="button" class="kind-chip" onclick={() => addConstraint(def.kind)}>
              + {def.label}
            </button>
          {/each}
        </div>

        {#each selected.constraints as constraint, index (index)}
          <div class="constraint-card">
            <div class="constraint-head">
              <strong>{constraintSummary(constraint)}</strong>
              <button type="button" class="remove-btn" onclick={() => removeConstraint(index)}>Remove</button>
            </div>
            <p class="kind-hint">
              {OVERLAY_CONSTRAINT_KINDS.find((k) => k.kind === constraint.kind)?.description ?? ''}
            </p>
            <label class="message-field">
              <span class="filter-label">Message (optional)</span>
              <input
                class="ui-input"
                value={constraint.message ?? ''}
                placeholder="Shown in Protocol compliance list"
                oninput={(e) => {
                  const message = (e.target as HTMLInputElement).value.trim() || undefined
                  updateConstraint(index, { ...constraint, message })
                }}
              />
            </label>
            {#if constraint.kind === 'element.forbiddenTypes'}
              <div class="type-checks">
                {#each FORBIDDEN_ELEMENT_TYPES as t (t.id)}
                  <label class="type-check">
                    <input
                      type="checkbox"
                      checked={constraint.types.includes(t.id)}
                      onchange={(e) =>
                        toggleForbiddenType(index, t.id, (e.target as HTMLInputElement).checked)}
                    />
                    {t.label}
                  </label>
                {/each}
              </div>
            {:else if constraint.kind === 'jump.maxRevolution'}
              <label class="max-field">
                <span class="filter-label">Max rotations per leg</span>
                <select
                  class="ui-select"
                  value={String(constraint.max)}
                  onchange={(e) =>
                    updateConstraint(index, {
                      ...constraint,
                      max: Number((e.target as HTMLSelectElement).value),
                    })}
                >
                  <option value="1">1 (single)</option>
                  <option value="2">2 (double)</option>
                  <option value="3">3 (triple — no quads)</option>
                  <option value="4">4 (quad)</option>
                </select>
              </label>
            {/if}
          </div>
        {:else}
          <p class="empty-list">Add at least one rule before applying to a program.</p>
        {/each}
      </SettingsSection>

      <div class="settings-actions detail-actions">
        <button
          type="button"
          class="settings-reset-btn"
          disabled={!doc || !selected.constraints.length}
          onclick={onApply}
        >
          Apply to open program
        </button>
        <button type="button" class="settings-reset-btn" onclick={onDuplicate}>Duplicate</button>
        <button type="button" class="settings-reset-btn danger" onclick={onDeleteClick}>Delete</button>
      </div>
      {#if !doc}
        <p class="foot-note">Open a program to apply a custom profile.</p>
      {/if}
    </div>
  {:else if templates.length === 0}
    <p class="empty-detail">Create a custom profile to edit rules.</p>
  {/if}
</div>

<ConfirmDialog
  open={deleteConfirmOpen && Boolean(selected)}
  title="Delete custom profile?"
  message={selected
    ? `"${selected.label}" will be removed from your library. Programs already using a copy keep their attached rules.`
    : ''}
  confirmLabel="Delete"
  cancelLabel="Cancel"
  danger={true}
  onConfirm={confirmDelete}
  onCancel={cancelDelete}
/>

<style>
  .custom-profiles {
    display: grid;
    grid-template-columns: minmax(10rem, 14rem) minmax(0, 1fr);
    gap: 12px;
    flex: 1;
    min-height: 0;
    align-items: stretch;
  }

  .custom-profiles.list-only {
    grid-template-columns: 1fr;
  }

  .master {
    min-width: 0;
    overflow: auto;
  }

  .master.hidden {
    display: none;
  }

  .detail {
    min-width: 0;
    overflow: auto;
    display: flex;
    flex-direction: column;
    gap: 8px;
    border-left: 1px solid var(--border-frost-subtle);
    padding-left: 12px;
  }

  .list-only .detail {
    border-left: none;
    padding-left: 0;
  }

  .lead {
    margin: 0 0 8px;
    font-size: 10px;
    color: var(--edge);
    line-height: 1.4;
  }

  .template-list {
    list-style: none;
    margin: 8px 0 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 4px;
  }

  .template-item {
    width: 100%;
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px;
    padding: 6px 8px;
    border: 1px solid var(--border-frost-subtle);
    border-radius: var(--control-radius);
    background: var(--surface-pane-faint);
    font-size: 10px;
    text-align: left;
    cursor: pointer;
  }

  .template-item.active {
    border-color: var(--border-accent-medium);
    background: var(--surface-accent-faint);
  }

  .template-label {
    flex: 1 1 auto;
    min-width: 0;
    color: var(--ink);
    font-weight: 500;
  }

  .constraint-count,
  .attached-badge {
    font-size: 8px;
    letter-spacing: 0.4px;
    text-transform: uppercase;
    color: var(--edge);
  }

  .attached-badge {
    color: var(--accent-coral);
  }

  .detail-header {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .back-btn {
    align-self: flex-start;
    font-size: 10px;
    padding: 4px 0;
    border: none;
    background: none;
    color: var(--accent-coral);
    cursor: pointer;
  }

  .name-field {
    display: flex;
    flex-direction: column;
    gap: 4px;
  }

  .filter-label {
    font-size: 9px;
    font-weight: 500;
    letter-spacing: 0.5px;
    text-transform: uppercase;
    color: var(--edge);
  }

  .ui-input {
    padding: 5px 7px;
    border: 1px solid var(--border-frost);
    background: var(--surface-input);
    border-radius: var(--control-radius);
    font-size: 11px;
    font-family: inherit;
    width: 100%;
    box-sizing: border-box;
  }

  .kind-chips {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    margin-bottom: 10px;
  }

  .kind-chip {
    font-size: 9px;
    padding: 4px 8px;
    border: 1px solid var(--border-frost-subtle);
    border-radius: var(--control-radius);
    background: var(--surface-pane-faint);
    color: var(--ink);
    cursor: pointer;
  }

  .constraint-card {
    border: 1px solid var(--border-frost-subtle);
    border-radius: var(--control-radius);
    padding: 8px;
    margin-bottom: 8px;
    background: var(--surface-pane-faint);
  }

  .constraint-head {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 8px;
    font-size: 10px;
  }

  .remove-btn {
    font-size: 9px;
    border: none;
    background: none;
    color: var(--edge);
    cursor: pointer;
    text-decoration: underline;
  }

  .kind-hint {
    margin: 4px 0 8px;
    font-size: 9px;
    color: var(--edge);
    line-height: 1.35;
  }

  .message-field,
  .max-field {
    display: flex;
    flex-direction: column;
    gap: 4px;
    margin-top: 6px;
  }

  .type-checks {
    display: flex;
    flex-wrap: wrap;
    gap: 8px 12px;
    margin-top: 8px;
  }

  .type-check {
    display: flex;
    align-items: center;
    gap: 4px;
    font-size: 10px;
    color: var(--ink);
  }

  .detail-actions {
    margin-top: 4px;
  }

  .settings-reset-btn.danger {
    color: var(--warn);
  }

  .empty-list,
  .empty-detail,
  .foot-note {
    margin: 0;
    font-size: 10px;
    color: var(--edge);
    line-height: 1.35;
  }

  @media (max-width: 32rem) {
    .custom-profiles:not(.list-only) {
      grid-template-columns: 1fr;
    }

    .detail {
      display: none;
    }

    .custom-profiles.list-only .detail {
      display: flex;
    }
  }
</style>
