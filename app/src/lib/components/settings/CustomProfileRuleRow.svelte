<script lang="ts">
  import DecimalStepper from '../design/DecimalStepper.svelte'
  import { FORBIDDEN_ELEMENT_TYPES } from '../../compliance/constraintKinds'
  import {
    formatDurationClock,
    parseDurationClock,
    RULE_EFFECT_OPTIONS,
    RULE_ROW_SCOPES,
    scopeDefinition,
  } from '../../compliance/ruleRegistry'
  import { ruleSummary } from '../../compliance/ruleTemplates'
  import type { CustomProfileRule, CustomProfileRuleEffect, CustomProfileRuleScope } from '../../types'

  interface Props {
    rule: CustomProfileRule
    onpatch?: (patch: Partial<CustomProfileRule>) => void
    onremove?: () => void
  }

  let { rule, onpatch, onremove }: Props = $props()

  const scopeDef = $derived(scopeDefinition(rule.scope))
  const effectOptions = $derived(
    RULE_EFFECT_OPTIONS.filter((e) => scopeDef?.allowedEffects.includes(e.id) ?? false),
  )

  let durationDraft = $state('')

  $effect(() => {
    durationDraft = rule.value != null ? formatDurationClock(rule.value) : '2:30'
  })

  function patch(patch: Partial<CustomProfileRule>) {
    onpatch?.(patch)
  }

  function onEffectChange(e: Event) {
    patch({ effect: (e.target as HTMLSelectElement).value as CustomProfileRuleEffect })
  }

  function onScopeChange(e: Event) {
    const scope = (e.target as HTMLSelectElement).value as CustomProfileRuleScope
    const def = scopeDefinition(scope)
    if (!def) return
    patch({
      scope,
      effect: def.defaultEffect,
      value: scope === 'duration.total' ? 150 : undefined,
      graceSec: scope === 'duration.total' ? 5 : undefined,
      target: scope === 'element.type' ? { types: ['choreo_sequence'] } : undefined,
      message: undefined,
    })
  }

  function commitDuration() {
    const parsed = parseDurationClock(durationDraft)
    if (parsed == null) {
      durationDraft = rule.value != null ? formatDurationClock(rule.value) : '2:30'
      return
    }
    patch({ value: parsed })
  }

  function toggleElementType(typeId: string, checked: boolean) {
    const types = new Set(rule.target?.types ?? [])
    if (checked) types.add(typeId)
    else types.delete(typeId)
    patch({ target: { ...rule.target, types: [...types] } })
  }
</script>

<div class="rule-row">
  <div class="rule-row-head">
    <span class="rule-summary">{ruleSummary(rule)}</span>
    <button type="button" class="remove-btn" onclick={() => onremove?.()}>Remove</button>
  </div>

  <div class="rule-row-fields">
    <label class="field">
      <span class="field-label">Effect</span>
      <select class="ui-select" value={rule.effect} onchange={onEffectChange}>
        {#each effectOptions as opt (opt.id)}
          <option value={opt.id}>{opt.label}</option>
        {/each}
      </select>
    </label>

    <label class="field">
      <span class="field-label">Subject</span>
      <select class="ui-select" value={rule.scope} onchange={onScopeChange}>
        {#each RULE_ROW_SCOPES as def (def.id)}
          <option value={def.id}>{def.label}</option>
        {/each}
      </select>
    </label>

    {#if scopeDef?.targetPicker === 'duration'}
      <label class="field">
        <span class="field-label">Duration</span>
        <input
          class="ui-input data"
          type="text"
          inputmode="numeric"
          placeholder="m:ss"
          bind:value={durationDraft}
          onblur={commitDuration}
          onkeydown={(e) => e.key === 'Enter' && commitDuration()}
        />
      </label>
      <label class="field field--narrow">
        <span class="field-label">Grace ±s</span>
        <DecimalStepper
          value={rule.graceSec ?? 0}
          min={0}
          max={30}
          step={1}
          format={(n) => String(Math.round(n))}
          editable
          ariaLabel="Duration grace seconds"
          onChange={(n) => patch({ graceSec: n })}
          onManualChange={(n) => patch({ graceSec: n })}
        />
      </label>
    {:else if scopeDef?.targetPicker === 'elementTypes'}
      <div class="field field--wide type-checks">
        {#each FORBIDDEN_ELEMENT_TYPES as t (t.id)}
          <label class="type-check">
            <input
              type="checkbox"
              checked={rule.target?.types?.includes(t.id) ?? false}
              onchange={(e) => toggleElementType(t.id, (e.target as HTMLInputElement).checked)}
            />
            {t.label}
          </label>
        {/each}
      </div>
    {/if}
  </div>

  <label class="message-field">
    <span class="field-label">Message (optional)</span>
    <input
      class="ui-input"
      value={rule.message ?? ''}
      placeholder="Shown in Protocol compliance list"
      oninput={(e) => {
        const message = (e.target as HTMLInputElement).value.trim() || undefined
        patch({ message })
      }}
    />
  </label>
</div>

<style>
  .rule-row {
    border: 1px solid var(--border-frost-subtle);
    border-radius: var(--control-radius);
    padding: 8px;
    margin-bottom: 8px;
    background: var(--surface-pane-faint);
  }

  .rule-row-head {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 8px;
    margin-bottom: 8px;
    font-size: var(--type-sm);
  }

  .rule-summary {
    color: var(--ink);
    font-weight: 500;
  }

  .remove-btn {
    font-size: var(--type-caption);
    border: none;
    background: none;
    color: var(--edge);
    cursor: pointer;
    text-decoration: underline;
    flex-shrink: 0;
  }

  .rule-row-fields {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    align-items: flex-end;
  }

  .field {
    display: flex;
    flex-direction: column;
    gap: 4px;
    min-width: 7rem;
    flex: 1 1 7rem;
  }

  .field--narrow {
    flex: 0 1 5.5rem;
    min-width: 5.5rem;
  }

  .field--wide {
    flex: 1 1 100%;
    min-width: 0;
  }

  .field-label {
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

  .message-field {
    display: flex;
    flex-direction: column;
    gap: 4px;
    margin-top: 8px;
  }

  .type-checks {
    display: flex;
    flex-wrap: wrap;
    gap: 8px 12px;
  }

  .type-check {
    display: flex;
    align-items: center;
    gap: 4px;
    font-size: var(--type-sm);
    color: var(--ink);
  }
</style>
