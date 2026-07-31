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
    explicitBuilderRules,
    jumpBlockCodes,
    jumpMandatoryCodes,
    overlayWithRules,
    setSpinBlockChangeFoot,
    setSpinBlockCombo,
    setSpinBlockFlyIn,
    setSpinNoChangeFootOnFlyIn,
    setSpinNoFlyInOnChangeFoot,
    setSpinRequireChangeFoot,
    setSpinRequireFlyIn,
    spinBlockChangeFoot,
    spinBlockCodes,
    spinBlockCombo,
    spinBlockFlyIn,
    spinNoChangeFootOnFlyIn,
    spinNoFlyInOnChangeFoot,
    spinRequireChangeFoot,
    spinRequireFlyIn,
    toggleJumpBlockCode,
    toggleJumpBlockRotation,
    toggleJumpBlockType,
    toggleJumpMandatoryCode,
    toggleJumpMandatoryType,
    toggleSpinBlockCode,
    toggleSpinBlockLevel,
    toggleSpinBlockType,
  } from '../../compliance/customProfileEditor'
  import { createRuleForScope, RULE_ROW_SCOPES } from '../../compliance/ruleRegistry'
  import { program } from '../../store'
  import type { CustomProfileRule, ComplianceOverlay } from '../../types'
  import ConfirmDialog from '../studio/ConfirmDialog.svelte'
  import CustomProfileRuleRow from './CustomProfileRuleRow.svelte'
  import SettingsCollapsibleSection from './SettingsCollapsibleSection.svelte'
  import JumpComplianceGrid from './JumpComplianceGrid.svelte'
  import SpinComplianceGrid from './SpinComplianceGrid.svelte'
  import SpinFeatureShortcuts from './SpinFeatureShortcuts.svelte'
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
  const rowRules = $derived(explicitBuilderRules(rules))
  const jumpBadge = $derived(
    [
      mandatoryCodes.length ? `${mandatoryCodes.length} req` : '',
      blockCodes.length ? `${blockCodes.length} blocked` : '',
    ]
      .filter(Boolean)
      .join(' · ') || undefined,
  )
  const blockedSpinCodes = $derived(spinBlockCodes(rules))
  const spinBadge = $derived(
    [
      spinRequireFlyIn(rules) || spinRequireChangeFoot(rules) ? 'req' : '',
      spinBlockFlyIn(rules) ||
      spinBlockChangeFoot(rules) ||
      spinBlockCombo(rules) ||
      spinNoFlyInOnChangeFoot(rules) ||
      spinNoChangeFootOnFlyIn(rules)
        ? 'features'
        : '',
      blockedSpinCodes.length ? `${blockedSpinCodes.length} blocked` : '',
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

  function addRowRule(scope: import('../../types').CustomProfileRuleScope) {
    updateRules((r) => [...r, createRuleForScope(scope)])
  }

  function removeRule(ruleId: string) {
    updateRules((r) => r.filter((x) => x.id !== ruleId))
  }

  function patchRule(ruleId: string, patch: Partial<CustomProfileRule>) {
    updateRules((r) => r.map((x) => (x.id === ruleId ? { ...x, ...patch } : x)))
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
        defaultExpanded={true}
      >
        <SettingsCollapsibleSection
          title="Mandatory"
          nested
          resetKey={selectedId}
          badge={mandatoryCodes.length ? String(mandatoryCodes.length) : undefined}
          defaultExpanded={true}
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
          defaultExpanded={true}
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
        title="Spins"
        badge={spinBadge}
        resetKey={selectedId}
        defaultExpanded={true}
      >
        <SettingsCollapsibleSection
          title="Features"
          nested
          resetKey={selectedId}
          defaultExpanded={true}
        >
          <p class="settings-section-lead">
            F/C pills compile to spin feature rules. Combination toggles cover ISU patterns like “no
            fly-in on change-of-foot combos.”
          </p>
          <SpinFeatureShortcuts
            requireFlyIn={spinRequireFlyIn(rules)}
            requireChangeFoot={spinRequireChangeFoot(rules)}
            blockFlyIn={spinBlockFlyIn(rules)}
            blockChangeFoot={spinBlockChangeFoot(rules)}
            blockCombo={spinBlockCombo(rules)}
            noFlyInOnChangeFoot={spinNoFlyInOnChangeFoot(rules)}
            noChangeFootOnFlyIn={spinNoChangeFootOnFlyIn(rules)}
            ontogglerequiref={() =>
              updateRules((r) => setSpinRequireFlyIn(r, !spinRequireFlyIn(r)))}
            ontogglerequirec={() =>
              updateRules((r) => setSpinRequireChangeFoot(r, !spinRequireChangeFoot(r)))}
            ontoggleblockf={() => updateRules((r) => setSpinBlockFlyIn(r, !spinBlockFlyIn(r)))}
            ontoggleblockc={() =>
              updateRules((r) => setSpinBlockChangeFoot(r, !spinBlockChangeFoot(r)))}
            ontoggleblockcombo={() => updateRules((r) => setSpinBlockCombo(r, !spinBlockCombo(r)))}
            ontogglenofo={() =>
              updateRules((r) => setSpinNoFlyInOnChangeFoot(r, !spinNoFlyInOnChangeFoot(r)))}
            ontogglenocf={() =>
              updateRules((r) => setSpinNoChangeFootOnFlyIn(r, !spinNoChangeFootOnFlyIn(r)))}
          />
        </SettingsCollapsibleSection>

        <SettingsCollapsibleSection
          title="Block"
          nested
          resetKey={selectedId}
          badge={blockedSpinCodes.length ? String(blockedSpinCodes.length) : undefined}
          defaultExpanded={true}
        >
          <p class="settings-section-lead">
            Block a spin type and level — applies to all F/C variants of that cell.
          </p>
          <SpinComplianceGrid
            selected={blockedSpinCodes}
            ontogglecell={(code) => updateRules((r) => toggleSpinBlockCode(r, code))}
            ontogglerow={(type) => updateRules((r) => toggleSpinBlockType(r, type))}
            ontogglecol={(level) => updateRules((r) => toggleSpinBlockLevel(r, level))}
          />
        </SettingsCollapsibleSection>
      </SettingsCollapsibleSection>

      <SettingsCollapsibleSection
        title="Rules"
        resetKey={selectedId}
        badge={rowRules.length ? String(rowRules.length) : undefined}
        defaultExpanded={true}
      >
        <p class="settings-section-lead">
          Sentence rules — duration, forbidden types. Jump and spin shortcuts above compile separately.
        </p>
        <div class="kind-chips" role="group" aria-label="Add rule">
          {#each RULE_ROW_SCOPES as def (def.id)}
            <button type="button" class="kind-chip" onclick={() => addRowRule(def.id)}>
              + {def.addLabel}
            </button>
          {/each}
        </div>
        {#each rowRules as rule (rule.id)}
          <CustomProfileRuleRow
            {rule}
            onpatch={(patch) => patchRule(rule.id, patch)}
            onremove={() => removeRule(rule.id)}
          />
        {:else}
          <p class="empty-list">Add a rule — e.g. duration limit or no spin features.</p>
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
    font-size: var(--type-sm);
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
    font-size: var(--type-sm);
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
    font-size: var(--type-micro);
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
    font-size: var(--type-sm);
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
    font-size: var(--type-caption);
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
    font-size: var(--type-md);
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
    font-size: var(--type-caption);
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
    font-size: var(--type-sm);
  }

  .remove-btn {
    font-size: var(--type-caption);
    border: none;
    background: none;
    color: var(--edge);
    cursor: pointer;
    text-decoration: underline;
  }

  .kind-hint {
    margin: 4px 0 8px;
    font-size: var(--type-caption);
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
    font-size: var(--type-sm);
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
    font-size: var(--type-sm);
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
