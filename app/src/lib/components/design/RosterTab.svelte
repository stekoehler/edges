<script lang="ts">
  import { isCompileableTurnEvent, turnCodeFromEvent } from '../../engine/stepSequence'
  import {
    applyBuilderToSelected,
    athleteProfile,
    beginPlacementGhost,
    program,
    updateTurnCode,
  } from '../../store'
  import { isDerivedEditTarget } from '../../studio/designEditGrammar'
  import {
    candidatesForSlot,
    rosterCodesForFilter,
    rosterFilterForEvent,
    type RosterFilterKind,
  } from '../../studio/rosterCandidates'
  import type { BuilderMode } from '../../studio/placement'
  import type { AthleteProfile } from '../../types-athlete'
  import type { ProgramDocument } from '../../types'

  interface Props {
    selected?: string | null
    onPicked?: (detail: { code: string; applied: boolean }) => void
  }

  let { selected = null, onPicked }: Props = $props()

  let profile = $state<AthleteProfile | null>(null)
  let doc = $state<ProgramDocument | null>(null)
  let filter = $state<RosterFilterKind>('jump')
  let lastFilterSync = $state<string | null>(null)

  athleteProfile.subscribe((v) => {
    profile = v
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

    if (selectedEvent && doc && slotLegal.has(code)) {
      if (isCompileableTurnEvent(selectedEvent)) {
        updateTurnCode(selectedEvent.id, code)
      } else if (selected) {
        applyBuilderToSelected(selected, code, mode)
      }
      applied = true
    } else {
      beginPlacementGhost({ code, mode })
    }

    onPicked?.({ code, applied })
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
        class:active={filter === 'jump'}
        aria-selected={filter === 'jump'}
        onclick={() => (filter = 'jump')}
      >
        Jumps
      </button>
      <button
        type="button"
        role="tab"
        class:active={filter === 'spin'}
        aria-selected={filter === 'spin'}
        onclick={() => (filter = 'spin')}
      >
        Spins
      </button>
      <button
        type="button"
        role="tab"
        class:active={filter === 'step'}
        aria-selected={filter === 'step'}
        onclick={() => (filter = 'step')}
      >
        Steps
      </button>
    </div>

    {#if !profile}
      <span class="hint">Load an athlete profile to browse roster.</span>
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
  }
  .filters button {
    padding: 4px 8px;
    font-size: 9px;
    font-weight: 500;
    letter-spacing: 0.6px;
    text-transform: uppercase;
    color: var(--edge);
    background: transparent;
    border: 1px solid transparent;
    border-radius: 3px;
    cursor: pointer;
    font-family: inherit;
    white-space: nowrap;
  }
  .filters button.active {
    color: var(--ink);
    border-color: rgba(185, 215, 234, 0.55);
    background: rgba(255, 255, 255, 0.35);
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
    font-size: 9px;
    border: 1px solid rgba(185, 215, 234, 0.55);
    border-radius: 3px;
    background: rgba(255, 255, 255, 0.35);
    color: var(--ink);
    cursor: pointer;
    font-family: inherit;
  }
  .chip:hover {
    background: rgba(118, 159, 205, 0.2);
  }
  .chip.current {
    border-color: rgba(118, 159, 205, 0.85);
    background: rgba(118, 159, 205, 0.22);
    font-weight: 600;
  }
  .chip.legal:not(.current) {
    border-color: rgba(118, 159, 205, 0.45);
  }
  .hint {
    font-size: 10px;
    color: var(--edge);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
</style>
