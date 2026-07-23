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
  <div class="segment-control design-segment-control" role="group" aria-label="Program segment">
    {#each ['short', 'free'] as seg (seg)}
      {@const segDisabled =
        disabled || (seg === 'short' && !shortEnabled)}
      <button
        type="button"
        class="design-segment-btn"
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
    margin-left: 10px;
    background: var(--surface-pane-faint);
  }
  .design-segment-btn.unavailable {
    opacity: 0.35;
    cursor: not-allowed;
    text-decoration: line-through;
    text-decoration-color: var(--text-decoration-muted);
  }
  .design-segment-btn:disabled:not(.unavailable) {
    opacity: 0.45;
    cursor: default;
  }
</style>
