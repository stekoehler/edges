<script lang="ts">
  import { isCompileableTurnEvent, turnCodeFromEvent } from '../../engine/stepSequence'
  import {
    applyBuilderToSelected,
    athleteProfile,
    beginPlacementGhost,
    builderReplaceTargetId,
    clearBuilderReplace,
    placeElementAt,
    placementAnchorPos,
    program,
    updateTurnCode,
  } from '../../store'
  import { get } from 'svelte/store'
  import { isDerivedEditTarget } from '../../studio/designEditGrammar'
  import {
    candidatesForSlot,
    rosterCodesForFilter,
    rosterFilterForEvent,
    type RosterFilterKind,
  } from '../../studio/rosterCandidates'
  import type { BuilderMode } from '../../studio/placement'
  import { studioConfig } from '../../studio/studioConfig'
  import type { AthleteProfile } from '../../types-athlete'
  import type { ProgramDocument } from '../../types'

  interface Props {
    selected?: string | null
    onPicked?: (detail: { code: string; applied: boolean; placed?: boolean }) => void
  }

  let { selected = null, onPicked }: Props = $props()

  let profile = $state<AthleteProfile | null>(null)
  let doc = $state<ProgramDocument | null>(null)
  let filter = $state<RosterFilterKind>('jump')
  let lastFilterSync = $state<string | null>(null)
  let ignoreRosterGating = $state(false)

  athleteProfile.subscribe((v) => {
    profile = v
  })
  studioConfig.subscribe((v) => {
    ignoreRosterGating = v.ignoreRosterGating
  })
  program.subscribe((v) => {
    doc = v
  })

  const selectedEvent = $derived(
    selected && doc ? (doc.events.find((e) => e.id === selected) ?? null) : null,
  )

  $effect(() => {
    const id = selected
    if (!id || id === lastFilterSync) return
    lastFilterSync = id
    const ev = doc?.events.find((e) => e.id === id)
    if (ev) filter = rosterFilterForEvent(ev)
  })

  const rosterCodes = $derived.by(() => {
    if (!profile) return []
    return rosterCodesForFilter(profile, filter)
  })

  const currentCode = $derived.by(() => {
    if (!selectedEvent) return ''
    if (isCompileableTurnEvent(selectedEvent)) return turnCodeFromEvent(selectedEvent)
    return selectedEvent.element?.code ?? ''
  })

  const slotLegal = $derived.by(() => {
    if (!profile || !selectedEvent || !doc) return new Set<string>()
    if (isDerivedEditTarget(doc, selectedEvent)) return new Set<string>()
    return new Set(candidatesForSlot(profile, selectedEvent))
  })

  function pickCode(code: string) {
    if (!profile) return
    const mode = filter as BuilderMode
    let applied = false
    let placed = false

    if (selectedEvent && doc && slotLegal.has(code)) {
      if (isCompileableTurnEvent(selectedEvent)) {
        updateTurnCode(selectedEvent.id, code)
      } else if (selected) {
        applyBuilderToSelected(selected, code, mode)
      }
      applied = true
      if (get(builderReplaceTargetId)) clearBuilderReplace()
    } else if (get(placementAnchorPos)) {
      placeElementAt({ code, mode })
      placed = true
    } else {
      beginPlacementGhost({ code, mode })
    }

    onPicked?.({ code, applied, placed })
  }

  const emptyLabel = $derived(
    filter === 'jump' ? 'No jumps in roster' : filter === 'spin' ? 'No spins in roster' : 'No steps in roster',
  )
</script>

<div class="roster-tab">
  <div class="roster-row">
    <div class="filters" role="tablist" aria-label="Roster type">
      <button
        type="button"
        role="tab"
        class="design-filter-btn"
        class:active={filter === 'jump'}
        aria-selected={filter === 'jump'}
        onclick={() => (filter = 'jump')}
      >
        Jumps
      </button>
      <button
        type="button"
        role="tab"
        class="design-filter-btn"
        class:active={filter === 'spin'}
        aria-selected={filter === 'spin'}
        onclick={() => (filter = 'spin')}
      >
        Spins
      </button>
      <button
        type="button"
        role="tab"
        class="design-filter-btn"
        class:active={filter === 'step'}
        aria-selected={filter === 'step'}
        onclick={() => (filter = 'step')}
      >
        Steps
      </button>
    </div>

    {#if !profile}
      <span class="hint">
        {#if ignoreRosterGating}
          No athlete profile loaded — use the builder below to place any element.
        {:else}
          Load an athlete profile to browse roster, or turn off known-element gating under
          Settings → Studio.
        {/if}
      </span>
    {:else if rosterCodes.length === 0}
      <span class="hint">{emptyLabel}</span>
    {:else}
      <div class="chips" role="listbox" aria-label="Roster elements">
        {#each rosterCodes as code (code)}
          <button
            type="button"
            role="option"
            aria-selected={code === currentCode}
            class="chip data"
            class:current={code === currentCode}
            class:legal={slotLegal.has(code)}
            title={slotLegal.has(code) ? 'Apply to selection' : 'Stage for placement'}
            onclick={() => pickCode(code)}
          >
            {code}
          </button>
        {/each}
      </div>
    {/if}
  </div>
</div>

<style>
  .roster-tab {
    flex: 0 0 auto;
    padding: var(--design-tab-pad-y) var(--design-tab-pad-x);
    overflow: hidden;
  }
  .roster-row {
    display: flex;
    align-items: flex-start;
    gap: var(--space-2);
    min-width: 0;
  }
  .filters {
    display: flex;
    gap: 3px;
    flex-shrink: 0;
    align-items: flex-end;
  }
  .chips {
    display: flex;
    flex: 1 1 auto;
    gap: 4px;
    min-width: 0;
    flex-wrap: wrap;
    align-content: flex-start;
    padding: 1px 0;
  }
  .chip {
    flex: 0 0 auto;
    padding: 3px 7px;
    font-size: var(--type-caption);
    border: 1px solid var(--border-frost);
    border-radius: var(--control-radius);
    background: var(--surface-input);
    color: var(--ink);
    cursor: pointer;
    font-family: inherit;
  }
  .chip:hover {
    background: var(--surface-accent-soft);
  }
  .chip.current {
    border-color: var(--active-accent-border);
    background: var(--hover-accent-medium);
    font-weight: 600;
  }
  .chip.legal:not(.current) {
    border-color: var(--border-accent-subtle);
  }
  .hint {
    font-size: var(--type-sm);
    color: var(--edge);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
</style>
