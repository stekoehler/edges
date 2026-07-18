<script lang="ts">
  import { athleteProfile, program, setProgramSegment } from '../../store'
  import { resolveComplianceCategory } from '../../studio/ageGroupResolver'
  import {
    segmentLabel,
    normalizeProgramSegment,
    shortProgramInScope,
  } from '../../studio/rulesetResolver'
  import type { AthleteProfile } from '../../types-athlete'
  import type { ProgramDocument, ProgramSegment } from '../../types'

  interface Props {
    disabled?: boolean
  }

  let { disabled = false }: Props = $props()

  let doc = $state<ProgramDocument | null>(null)
  let athlete = $state<AthleteProfile | null>(null)

  program.subscribe((v) => {
    doc = v
  })
  athleteProfile.subscribe((v) => {
    athlete = v
  })

  const segment = $derived(doc ? normalizeProgramSegment(doc.segment) : 'short')
  const complianceCategory = $derived(
    resolveComplianceCategory(athlete) ?? doc?.competition?.category ?? null,
  )
  const shortEnabled = $derived(shortProgramInScope(complianceCategory))

  function select(seg: ProgramSegment) {
    if (disabled || !doc || segment === seg) return
    if (seg === 'short' && !shortEnabled) return
    setProgramSegment(seg)
  }
</script>

{#if doc}
  <div class="segment-control" role="group" aria-label="Program segment">
    {#each ['short', 'free'] as seg (seg)}
      {@const segDisabled =
        disabled || (seg === 'short' && !shortEnabled)}
      <button
        type="button"
        class="seg-btn"
        class:active={segment === seg}
        class:unavailable={seg === 'short' && !shortEnabled}
        disabled={segDisabled}
        title={seg === 'short' && !shortEnabled
          ? 'No Short Program for this age group'
          : undefined}
        onclick={() => select(seg as ProgramSegment)}
      >
        {segmentLabel(seg as ProgramSegment)}
      </button>
    {/each}
  </div>
{/if}

<style>
  .segment-control {
    display: inline-flex;
    align-items: center;
    gap: 2px;
    margin-left: 10px;
    padding: 2px;
    border: 1px solid rgba(185, 215, 234, 0.45);
    border-radius: 4px;
    background: rgba(255, 255, 255, 0.2);
    flex-shrink: 0;
  }
  .seg-btn {
    padding: 3px 9px;
    font-size: 9px;
    font-weight: 600;
    letter-spacing: 0.4px;
    text-transform: uppercase;
    border: 1px solid transparent;
    border-radius: 3px;
    background: transparent;
    color: var(--edge);
    cursor: pointer;
    font-family: inherit;
  }
  .seg-btn.active {
    color: var(--ink);
    border-color: rgba(118, 159, 205, 0.55);
    background: rgba(255, 255, 255, 0.55);
  }
  .seg-btn.unavailable {
    opacity: 0.35;
    cursor: not-allowed;
    text-decoration: line-through;
    text-decoration-color: rgba(120, 130, 140, 0.55);
  }
  .seg-btn:disabled:not(.unavailable) {
    opacity: 0.45;
    cursor: default;
  }
</style>
