<script lang="ts">
  import type { PaneSlotLayout } from '../layout/paneSlotLayout'
  import type { RinksideProjectionSnapshot } from '../projection'
  import RinksidePaneFrame from '../RinksidePaneFrame.svelte'

  interface Props {
    snapshot: RinksideProjectionSnapshot
    layout: PaneSlotLayout
  }

  let { snapshot, layout }: Props = $props()
</script>

<RinksidePaneFrame title="Notes" paneId="notes" {layout}>
  {#if !snapshot.doc}
    <p class="empty">Load a program to read handoff notes.</p>
  {:else if !snapshot.notes}
    <p class="empty">No program notes on this document.</p>
  {:else}
    <div class="notes-body">{snapshot.notes}</div>
  {/if}
</RinksidePaneFrame>

<style>
  .empty {
    margin: 0;
    padding: var(--space-3);
    color: var(--edge);
    font-size: var(--type-sm);
    line-height: 1.45;
  }
  .notes-body {
    padding: var(--space-3);
    font-size: var(--type-md);
    line-height: 1.55;
    white-space: pre-wrap;
  }
</style>
