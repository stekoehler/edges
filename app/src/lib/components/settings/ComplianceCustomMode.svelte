<script lang="ts">
  import {
    applyCustomProfileToProgram,
    customProfileRuleCount,
    deleteCustomProfileTemplate,
    duplicateCustomProfileTemplate,
    listCustomProfileTemplates,
    newCustomProfileTemplate,
    saveCustomProfileTemplate,
  } from '../../compliance/customProfiles'
  import {
    editableRules,
    jumpBlockCodes,
    jumpMandatoryCodes,
    overlayWithRules,
    toggleJumpBlockCode,
    toggleJumpBlockRotation,
    toggleJumpBlockType,
    toggleJumpMandatoryCode,
    toggleJumpMandatoryType,
  } from '../../compliance/customProfileEditor'
  import {
    createOtherRule,
    OTHER_RULE_TEMPLATES,
    ruleSummary,
  } from '../../compliance/ruleTemplates'
  import { FORBIDDEN_ELEMENT_TYPES } from '../../compliance/constraintKinds'
  import { program } from '../../store'
  import type { CustomProfileRule, CustomProfileRuleScope, ComplianceOverlay } from '../../types'
  import ConfirmDialog from '../studio/ConfirmDialog.svelte'
  import SettingsCollapsibleSection from './SettingsCollapsibleSection.svelte'
  import JumpComplianceGrid from './JumpComplianceGrid.svelte'
  import SettingsSection from './SettingsSection.svelte'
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

  const rules = $derived(selected ? editableRules(selected) : [])
  const mandatoryCodes = $derived(jumpMandatoryCodes(rules))
  const blockCodes = $derived(jumpBlockCodes(rules))
  const otherRules = $derived(rules.filter((r) => !r.scope.startsWith('jump.')))
  const jumpBadge = $derived(
    [
      mandatoryCodes.length ? `${mandatoryCodes.length} req` : '',
      blockCodes.length ? `${blockCodes.length} blocked` : '',
    ]
      .filter(Boolean)
      .join(' · ') || undefined,
  )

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
    if (customProfileRuleCount(overlay) === 0) return
    saveCustomProfileTemplate(overlay)
    refreshPrefs()
  }

  function updateRules(mutator: (rules: CustomProfileRule[]) => CustomProfileRule[]) {
    if (!selected) return
    const nextRules = mutator(editableRules(selected))
    persist(overlayWithRules(selected, nextRules))
  }

  function onNew() {
    const created = newCustomProfileTemplate()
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
    persist(mutator(structuredClone(selected)))
  }

  function addOtherRule(scope: CustomProfileRuleScope) {
    updateRules((r) => [...r, createOtherRule(scope)])
  }

  function removeRule(ruleId: string) {
    updateRules((r) => r.filter((x) => x.id !== ruleId))
  }

  function patchRule(ruleId: string, patch: Partial<CustomProfileRule>) {
    updateRules((r) => r.map((x) => (x.id === ruleId ? { ...x, ...patch } : x)))
  }

  function toggleElementType(ruleId: string, typeId: string, checked: boolean) {
    const rule = rules.find((r) => r.id === ruleId)
    if (!rule || rule.scope !== 'element.type') return
    const types = new Set(rule.target?.types ?? [])
    if (checked) types.add(typeId)
    else types.delete(typeId)
    patchRule(ruleId, { target: { ...rule.target, types: [...types] } })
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
                <span class="constraint-count"
                  >{customProfileRuleCount(t)} rule{customProfileRuleCount(t) === 1 ? '' : 's'}</span
                >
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

      <SettingsCollapsibleSection
        title="Jumps"
        badge={jumpBadge}
        resetKey={selectedId}
        defaultExpanded={Boolean(jumpBadge)}
      >
        <SettingsCollapsibleSection
          title="Mandatory"
          nested
          resetKey={selectedId}
          badge={mandatoryCodes.length ? String(mandatoryCodes.length) : undefined}
          defaultExpanded={mandatoryCodes.length > 0}
        >
          <p class="settings-section-lead">Each selected jump must appear at least once (solo jumps).</p>
          <JumpComplianceGrid
            mode="mandatory"
            selected={mandatoryCodes}
            allowRowToggle={false}
            ontogglecell={(code) => updateRules((r) => toggleJumpMandatoryCode(r, code))}
            ontogglecol={(type) => updateRules((r) => toggleJumpMandatoryType(r, type))}
          />
        </SettingsCollapsibleSection>

        <SettingsCollapsibleSection
          title="Block"
          nested
          resetKey={selectedId}
          badge={blockCodes.length ? String(blockCodes.length) : undefined}
          defaultExpanded={blockCodes.length > 0}
        >
          <p class="settings-section-lead">
            All jumps allowed by default — click cells, rows, or columns to forbid.
          </p>
          <JumpComplianceGrid
            mode="block"
            selected={blockCodes}
            ontogglecell={(code) => updateRules((r) => toggleJumpBlockCode(r, code))}
            ontogglerow={(rot) => updateRules((r) => toggleJumpBlockRotation(r, rot))}
            ontogglecol={(type) => updateRules((r) => toggleJumpBlockType(r, type))}
          />
        </SettingsCollapsibleSection>
      </SettingsCollapsibleSection>

      <SettingsCollapsibleSection
        title="Other rules"
        resetKey={selectedId}
        badge={otherRules.length ? String(otherRules.length) : undefined}
        defaultExpanded={otherRules.length > 0}
      >
        <div class="kind-chips" role="group" aria-label="Add other rule">
          {#each OTHER_RULE_TEMPLATES as def (def.scope)}
            <button type="button" class="kind-chip" onclick={() => addOtherRule(def.scope)}>
              + {def.label}
            </button>
          {/each}
        </div>
        {#each otherRules as rule (rule.id)}
          <div class="constraint-card">
            <div class="constraint-head">
              <strong>{ruleSummary(rule)}</strong>
              <button type="button" class="remove-btn" onclick={() => removeRule(rule.id)}>Remove</button>
            </div>
            <label class="message-field">
              <span class="filter-label">Message (optional)</span>
              <input
                class="ui-input"
                value={rule.message ?? ''}
                oninput={(e) => {
                  const message = (e.target as HTMLInputElement).value.trim() || undefined
                  patchRule(rule.id, { message })
                }}
              />
            </label>
            {#if rule.scope === 'element.type'}
              <div class="type-checks">
                {#each FORBIDDEN_ELEMENT_TYPES as t (t.id)}
                  <label class="type-check">
                    <input
                      type="checkbox"
                      checked={rule.target?.types?.includes(t.id) ?? false}
                      onchange={(e) =>
                        toggleElementType(rule.id, t.id, (e.target as HTMLInputElement).checked)}
                    />
                    {t.label}
                  </label>
                {/each}
              </div>
            {/if}
          </div>
        {:else}
          <p class="empty-list">Spin features, forbidden element types, and more.</p>
        {/each}
      </SettingsCollapsibleSection>

      <div class="settings-actions detail-actions">
        <button
          type="button"
          class="settings-reset-btn"
          disabled={!doc || customProfileRuleCount(selected) === 0}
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

  .ui-input,
  .ui-select {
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

  .type-checks,
  .code-picks {
    display: flex;
    flex-wrap: wrap;
    gap: 8px 12px;
    margin-top: 8px;
    max-height: 9rem;
    overflow-y: auto;
    padding: 4px 0;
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
