<script lang="ts">
  import { program, setProgramSegment } from '../../store'
  import { segmentLabel, normalizeProgramSegment } from '../../studio/rulesetResolver'
  import type { ProgramDocument, ProgramSegment } from '../../types'

  interface Props {
    disabled?: boolean
  }

  let { disabled = false }: Props = $props()

  let doc = $state<ProgramDocument | null>(null)

  program.subscribe((v) => {
    doc = v
  })

  const segment = $derived(doc ? normalizeProgramSegment(doc.segment) : 'short')

  function select(seg: ProgramSegment) {
    if (disabled || !doc || segment === seg) return
    setProgramSegment(seg)
  }
</script>

{#if doc}
  <div class="segment-control" role="group" aria-label="Program segment">
    {#each ['short', 'free'] as seg (seg)}
      <button
        type="button"
        class="seg-btn"
        class:active={segment === seg}
        {disabled}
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
  .seg-btn:disabled {
    opacity: 0.45;
    cursor: default;
  }
</style>
