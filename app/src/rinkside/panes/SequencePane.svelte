<script lang="ts">
  import { seekTransport } from '../../lib/document/domains/transportControl'
  import { getAnnotationsForEvent } from '../../lib/document/read'
  import { formatTimecodeSec } from '../../lib/studio/transportTime'
  import type { ProgramEvent } from '../../lib/types'
  import type { PaneSlotLayout } from '../layout/paneSlotLayout'
  import type { RinksideProjectionSnapshot } from '../projection'
  import RinksidePaneFrame from '../RinksidePaneFrame.svelte'

  interface Props {
    snapshot: RinksideProjectionSnapshot
    layout: PaneSlotLayout
  }

  let { snapshot, layout }: Props = $props()

  let expandedNotes = $state<Record<string, boolean>>({})

  function toggleNotes(eventId: string) {
    expandedNotes = { ...expandedNotes, [eventId]: !expandedNotes[eventId] }
  }

  function rowLabel(event: ProgramEvent): string {
    return event.element?.code ?? event.label ?? event.id
  }

  function secondaryLabel(event: ProgramEvent): string | null {
    const code = event.element?.code
    const label = event.label?.trim()
    if (!code || !label || label === code) return null
    return label
  }

  function durationLabel(event: ProgramEvent): string | null {
    const durationSec = event.time.durationSec
    if (durationSec == null || durationSec <= 0) return null
    return `${durationSec.toFixed(1)}s`
  }

  function kindStripeVar(event: ProgramEvent): string {
    if (event.kind === 'transition') return 'var(--path)'
    if (event.kind === 'step') return 'var(--step)'
    if (event.kind === 'choreo' || event.kind === 'pose' || event.kind === 'theatrical') {
      return 'var(--spin)'
    }
    const type = event.element?.type ?? ''
    if (type.includes('spin')) return 'var(--spin)'
    if (type.includes('step')) return 'var(--step)'
    return 'var(--jump)'
  }


  type RowPlaybackState = 'active' | 'glide-from' | 'glide-to' | 'glide-to-strong' | null

  function rowPlaybackState(event: ProgramEvent): RowPlaybackState {
    if (snapshot.activeEvent?.id === event.id) return 'active'
    const glide = snapshot.glideContext
    if (!glide) return null
    if (event.id === glide.nextEvent.id) {
      return glide.pastMidpoint ? 'glide-to-strong' : 'glide-to'
    }
    if (!glide.pastMidpoint && event.id === glide.previousEvent.id) return 'glide-from'
    return null
  }

  function seekToEvent(event: ProgramEvent) {
    seekTransport(event.time.startSec)
  }
</script>

{#snippet eventBlock(event: ProgramEvent)}
  {@const notes = getAnnotationsForEvent(snapshot.doc, event.id)}
  {@const sublabel = secondaryLabel(event)}
  {@const duration = durationLabel(event)}
  {@const playbackState = rowPlaybackState(event)}
  <div class="seq-block" role="listitem">
    <div
      class="seq-row"
      class:active={playbackState === 'active'}
      class:glide-from={playbackState === 'glide-from'}
      class:glide-to={playbackState === 'glide-to'}
      class:glide-to-strong={playbackState === 'glide-to-strong'}
      aria-current={playbackState === 'active' ? 'true' : undefined}
    >
      <button
        type="button"
        class="seq-hit"
        aria-label={`${rowLabel(event)} at ${formatTimecodeSec(event.time.startSec)}`}
        onclick={() => seekToEvent(event)}
      >
        <span class="time data">{formatTimecodeSec(event.time.startSec)}</span>
        <span class="kind" style:--kind-stripe={kindStripeVar(event)} aria-hidden="true"></span>
        <span class="code">{rowLabel(event)}</span>
        {#if sublabel}
          <span class="sublabel">{sublabel}</span>
        {/if}
      </button>
      <span class="meta">
        {#if duration}
          <span class="duration data">{duration}</span>
        {/if}
        {#if notes.length}
          <button
            type="button"
            class="notes-badge"
            aria-expanded={expandedNotes[event.id] ?? false}
            aria-label={`${expandedNotes[event.id] ? 'Hide' : 'Show'} ${notes.length} note${notes.length === 1 ? '' : 's'}`}
            onclick={() => toggleNotes(event.id)}
          >
            {notes.length}
          </button>
        {/if}
      </span>
    </div>
    {#if notes.length && expandedNotes[event.id]}
      <ul class="inline-notes">
        {#each notes as note (note.id)}
          <li>{note.body}</li>
        {/each}
      </ul>
    {/if}
  </div>
{/snippet}

<RinksidePaneFrame title="Sequence" paneId="sequence" {layout}>
  {#if !snapshot.doc}
    <p class="empty">Load a program to see the running order.</p>
  {:else if !snapshot.eventCount}
    <p class="empty">No elements in this program.</p>
  {:else}
    <div class="sequence-list" role="list" aria-label="Program sequence">
      {#each snapshot.chapterizedSequence.chapters as bucket (bucket.chapter.id)}
        <h3 class="chapter-label">{bucket.chapter.label}</h3>
        {#each bucket.events as event (event.id)}
          {@render eventBlock(event)}
        {/each}
      {/each}
      {#if snapshot.chapterizedSequence.chapters.length && snapshot.chapterizedSequence.unchaptered.length}
        <h3 class="chapter-label">Other</h3>
      {/if}
      {#each snapshot.chapterizedSequence.unchaptered as event (event.id)}
        {@render eventBlock(event)}
      {/each}
    </div>
  {/if}
</RinksidePaneFrame>

<style>
  .empty {
    margin: var(--space-3);
    color: var(--edge);
    font-size: var(--type-sm);
  }
  .sequence-list {
    display: flex;
    flex-direction: column;
  }
  .chapter-label {
    position: sticky;
    top: 0;
    z-index: 1;
    margin: 0;
    padding: var(--space-2) var(--space-3) var(--space-1);
    font-size: var(--type-caption);
    font-weight: 650;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    color: var(--edge);
    background: color-mix(in oklab, var(--ice-deep, var(--ice)) 92%, transparent);
    border-bottom: 1px solid color-mix(in oklab, var(--frost, var(--ink)) 25%, transparent);
  }
  .seq-block {
    border-bottom: 1px solid color-mix(in oklab, var(--frost, var(--ink)) 22%, transparent);
  }
  .seq-row {
    display: flex;
    flex-direction: row;
    align-items: center;
    gap: var(--space-2);
    min-height: var(--rinkside-row-min-height);
    padding: var(--space-2) var(--space-3);
    border-left: 4px solid transparent;
  }
  .seq-hit {
    flex: 1 1 auto;
    min-width: 0;
    display: flex;
    flex-direction: row;
    align-items: center;
    gap: var(--space-2);
    padding: 0;
    border: none;
    background: transparent;
    color: inherit;
    font: inherit;
    text-align: left;
    cursor: pointer;
    touch-action: manipulation;
  }
  .seq-row.active {
    border-left-color: var(--accent);
    background: color-mix(in oklab, var(--accent) 12%, var(--ice-deep, var(--ice)));
    box-shadow: inset 0 0 0 1px color-mix(in oklab, var(--accent) 18%, transparent);
  }
  .seq-row.glide-from {
    border-left-color: color-mix(in oklab, var(--accent) 40%, transparent);
    background: color-mix(in oklab, var(--accent) 6%, var(--ice-deep, var(--ice)));
  }
  .seq-row.glide-to {
    border-left-color: color-mix(in oklab, var(--accent) 25%, transparent);
    background: color-mix(in oklab, var(--accent) 4%, var(--ice-deep, var(--ice)));
  }
  .seq-row.glide-to-strong {
    border-left-color: color-mix(in oklab, var(--accent) 40%, transparent);
    background: color-mix(in oklab, var(--accent) 8%, var(--ice-deep, var(--ice)));
  }
  .seq-row.active .code,
  .seq-row.glide-to-strong .code {
    font-weight: 700;
    color: var(--ink);
  }
  .time {
    flex: 0 0 4.25rem;
    font-size: var(--rinkside-seq-time-size);
    color: var(--edge);
    font-variant-numeric: tabular-nums;
    font-family: var(--font-data, inherit);
    white-space: nowrap;
  }
  .kind {
    flex: 0 0 0.35rem;
    align-self: stretch;
    min-height: 1.25rem;
    border-radius: 999px;
    background: var(--kind-stripe, var(--edge));
    opacity: 0.85;
  }
  .code {
    flex: 0 1 auto;
    min-width: 0;
    font-size: var(--rinkside-seq-code-size);
    letter-spacing: 0.03em;
    line-height: 1.2;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .sublabel {
    flex: 1 1 auto;
    min-width: 0;
    font-size: var(--type-caption);
    color: var(--edge);
    line-height: 1.2;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .sublabel::before {
    content: '·';
    margin: 0 0.35em;
    opacity: 0.65;
  }
  .meta {
    display: flex;
    align-items: center;
    justify-content: flex-end;
    gap: var(--space-2);
    flex-shrink: 0;
  }
  .duration {
    font-size: var(--type-caption);
    color: var(--edge);
    font-variant-numeric: tabular-nums;
    font-family: var(--font-data, inherit);
    white-space: nowrap;
  }
  .notes-badge {
    min-width: 1.75rem;
    min-height: 1.75rem;
    padding: 0 var(--space-1);
    border-radius: 999px;
    border: 1px solid color-mix(in oklab, var(--accent) 35%, transparent);
    background: color-mix(in oklab, var(--accent) 10%, transparent);
    color: var(--accent);
    font-size: var(--type-caption);
    font-weight: 650;
    font-variant-numeric: tabular-nums;
    cursor: pointer;
  }
  .inline-notes {
    margin: 0;
    padding: 0 var(--space-3) var(--space-2)
      calc(var(--space-3) + 4.25rem + 0.5rem + var(--space-2));
    font-size: var(--type-sm);
    color: var(--edge);
  }
  .inline-notes li {
    margin-bottom: var(--space-1);
  }
  @media (prefers-reduced-motion: no-preference) {
    .seq-row {
      transition: background 120ms ease, border-color 120ms ease;
    }
  }
</style>
