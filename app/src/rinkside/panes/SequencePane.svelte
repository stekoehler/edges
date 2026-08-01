<script lang="ts">
  import { onMount } from 'svelte'
  import { seekTransport } from '../../lib/document/domains/transportControl'
  import {
    getInlineEventNotes,
    sequenceRowTier,
  } from '../../lib/document/read'
  import { formatTimecodeSec } from '../../lib/studio/transportTime'
  import type { ProgramChapter, ProgramEvent } from '../../lib/types'
  import SequenceRowGlyph from '../components/SequenceRowGlyph.svelte'
  import type { PaneSlotLayout } from '../layout/paneSlotLayout'
  import type { RinksideProjectionSnapshot } from '../projection'
  import { rinksideGlyphSpecForEvent } from '../rinksideGlyphs'
  import RinksidePaneFrame from '../RinksidePaneFrame.svelte'

  interface Props {
    snapshot: RinksideProjectionSnapshot
    layout: PaneSlotLayout
  }

  let { snapshot, layout }: Props = $props()

  let expandedNotes = $state<Record<string, boolean>>({})
  let rowRefs = $state<Record<string, HTMLDivElement | undefined>>({})
  let reduceMotion = $state(false)
  let expandedChapters = $state<Record<string, boolean>>({})
  let manualChapterToggles = $state(false)

  onMount(() => {
    reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  })

  const currentChapterId = $derived(snapshot.sessionScope.chapter?.id ?? null)
  const windowEventIdSet = $derived(new Set(snapshot.sessionScope.windowEventIds))

  $effect(() => {
    if (manualChapterToggles || snapshot.sessionScope.kind !== 'chapter') return
    const id = currentChapterId
    if (id) {
      if (!expandedChapters[id]) {
        expandedChapters = { ...expandedChapters, [id]: true }
      }
      return
    }
    if (snapshot.chapterizedSequence.unchaptered.length && !expandedChapters['__unchaptered__']) {
      expandedChapters = { ...expandedChapters, '__unchaptered__': true }
    }
  })

  function toggleNotes(eventId: string) {
    expandedNotes = { ...expandedNotes, [eventId]: !expandedNotes[eventId] }
  }

  function toggleChapter(chapterId: string) {
    manualChapterToggles = true
    expandedChapters = { ...expandedChapters, [chapterId]: !expandedChapters[chapterId] }
  }

  function chapterExpanded(chapterId: string): boolean {
    return expandedChapters[chapterId] ?? chapterId === currentChapterId
  }

  function rowIndex(event: ProgramEvent): number | null {
    return snapshot.sequenceOrderIndex.get(event.id) ?? null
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

  function rowAriaLabel(event: ProgramEvent): string {
    const index = rowIndex(event)
    const label = rowLabel(event)
    const time = formatTimecodeSec(event.time.startSec)
    return index != null ? `${index}. ${label} at ${time}` : `${label} at ${time}`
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

  function scrollTargetEventId(): string | null {
    return snapshot.sessionScope.focusEventId
  }

  function showEventInList(event: ProgramEvent): boolean {
    if (snapshot.sessionScope.kind === 'window') {
      return windowEventIdSet.has(event.id)
    }
    return true
  }

  function windowRangeLabel(): string | null {
    if (snapshot.sessionScope.kind !== 'window' || !snapshot.sessionScope.windowEventIds.length) {
      return null
    }
    const indices = snapshot.sessionScope.windowEventIds
      .map((id) => snapshot.sequenceOrderIndex.get(id))
      .filter((n): n is number => n != null)
    if (!indices.length) return null
    const start = Math.min(...indices)
    const end = Math.max(...indices)
    return `Elements ${start}–${end} of ${snapshot.eventCount}`
  }

  $effect(() => {
    const targetId = scrollTargetEventId()
    if (!targetId) return
    const row = rowRefs[targetId]
    if (!row) return
    row.scrollIntoView({ block: 'nearest', behavior: reduceMotion ? 'auto' : 'smooth' })
  })
</script>

{#snippet eventBlock(event: ProgramEvent)}
  {@const inlineNotes = getInlineEventNotes(snapshot.doc, event.id)}
  {@const noteCount = inlineNotes.studio.length + inlineNotes.boards.length}
  {@const sublabel = secondaryLabel(event)}
  {@const playbackState = rowPlaybackState(event)}
  {@const index = rowIndex(event)}
  {@const tier = sequenceRowTier(event)}
  {@const glyphSpec = rinksideGlyphSpecForEvent(event)}
  <div class="seq-block" role="listitem">
    <div
      class="seq-row"
      class:scored={tier === 'scored'}
      class:connecting={tier === 'connecting'}
      bind:this={rowRefs[event.id]}
      class:active={playbackState === 'active'}
      class:glide-from={playbackState === 'glide-from'}
      class:glide-to={playbackState === 'glide-to'}
      class:glide-to-strong={playbackState === 'glide-to-strong'}
      aria-current={playbackState === 'active' ? 'true' : undefined}
    >
      <button
        type="button"
        class="seq-hit"
        aria-label={rowAriaLabel(event)}
        onclick={() => seekToEvent(event)}
      >
        {#if index != null}
          <span class="seq-index data" aria-hidden="true">{index}</span>
        {/if}
        <SequenceRowGlyph spec={glyphSpec} recessive={tier === 'connecting'} />
        <span class="time data">{formatTimecodeSec(event.time.startSec)}</span>
        <span class="code">{rowLabel(event)}</span>
        {#if sublabel}
          <span class="sublabel">{sublabel}</span>
        {/if}
      </button>
      {#if noteCount}
        <button
          type="button"
          class="notes-badge"
          aria-expanded={expandedNotes[event.id] ?? false}
          aria-label={`${expandedNotes[event.id] ? 'Hide' : 'Show'} ${noteCount} note${noteCount === 1 ? '' : 's'}`}
          onclick={() => toggleNotes(event.id)}
        >
          {noteCount}
        </button>
      {/if}
    </div>
    {#if noteCount && expandedNotes[event.id]}
      <ul class="inline-notes">
        {#each inlineNotes.studio as note (note.id)}
          <li class="note-studio">
            <span class="note-tag">Program</span>
            <span>{note.body}</span>
          </li>
        {/each}
        {#each inlineNotes.boards as note (note.id)}
          <li class="note-boards">
            <span class="note-tag">Session</span>
            <span>{note.body}</span>
          </li>
        {/each}
      </ul>
    {/if}
  </div>
{/snippet}

{#snippet chapterHeader(chapter: ProgramChapter, eventCount: number)}
  {@const expanded = chapterExpanded(chapter.id)}
  {@const current = chapter.id === currentChapterId}
  <button
    type="button"
    class="chapter-toggle"
    class:current
    aria-expanded={expanded}
    onclick={() => toggleChapter(chapter.id)}
  >
    <span class="chapter-name">{chapter.label}</span>
    <span class="chapter-meta data">{eventCount} elements{current ? ' · now' : ''}</span>
  </button>
{/snippet}

<RinksidePaneFrame title="Sequence" paneId="sequence" {layout}>
  {#if !snapshot.doc}
    <p class="empty">Load a program to see the running order.</p>
  {:else if !snapshot.eventCount}
    <p class="empty">No elements in this program.</p>
  {:else}
    <div class="sequence-list" role="list" aria-label="Program sequence">
      {#if windowRangeLabel()}
        <p class="scope-hint data">{windowRangeLabel()}</p>
      {/if}
      {#if snapshot.sessionScope.kind === 'chapter'}
        {#each snapshot.chapterizedSequence.chapters as bucket (bucket.chapter.id)}
          {@render chapterHeader(bucket.chapter, bucket.events.length)}
          {#if chapterExpanded(bucket.chapter.id)}
            {#each bucket.events as event (event.id)}
              {@render eventBlock(event)}
            {/each}
          {/if}
        {/each}
        {#if snapshot.chapterizedSequence.chapters.length && snapshot.chapterizedSequence.unchaptered.length}
          {@const otherId = '__unchaptered__'}
          <button
            type="button"
            class="chapter-toggle"
            aria-expanded={chapterExpanded(otherId)}
            onclick={() => toggleChapter(otherId)}
          >
            <span class="chapter-name">Other</span>
            <span class="chapter-meta data">{snapshot.chapterizedSequence.unchaptered.length} elements</span>
          </button>
          {#if chapterExpanded(otherId)}
            {#each snapshot.chapterizedSequence.unchaptered as event (event.id)}
              {@render eventBlock(event)}
            {/each}
          {/if}
        {/if}
      {:else}
        {#each snapshot.chapterizedSequence.chapters as bucket (bucket.chapter.id)}
          <h3 class="chapter-label">{bucket.chapter.label}</h3>
          {#each bucket.events as event (event.id)}
            {#if showEventInList(event)}
              {@render eventBlock(event)}
            {/if}
          {/each}
        {/each}
        {#if snapshot.chapterizedSequence.chapters.length && snapshot.chapterizedSequence.unchaptered.length}
          <h3 class="chapter-label">Other</h3>
        {/if}
        {#each snapshot.chapterizedSequence.unchaptered as event (event.id)}
          {#if showEventInList(event)}
            {@render eventBlock(event)}
          {/if}
        {/each}
      {/if}
    </div>
  {/if}
</RinksidePaneFrame>

<style>
  .empty {
    margin: var(--space-3);
    color: var(--edge);
    font-size: var(--type-sm);
  }
  .scope-hint {
    margin: 0;
    padding: var(--space-2) var(--space-3) var(--space-1);
    font-size: var(--type-caption);
    color: var(--edge);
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
  .chapter-toggle {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-2);
    width: 100%;
    margin: 0;
    padding: var(--space-2) var(--space-3);
    border: none;
    border-bottom: 1px solid color-mix(in oklab, var(--frost, var(--ink)) 25%, transparent);
    background: color-mix(in oklab, var(--ice-deep, var(--ice)) 92%, transparent);
    color: var(--edge);
    font: inherit;
    font-size: var(--type-caption);
    font-weight: 650;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    text-align: left;
    cursor: pointer;
    touch-action: manipulation;
    position: sticky;
    top: 0;
    z-index: 1;
  }
  .chapter-toggle.current {
    color: var(--ink);
    background: color-mix(in oklab, var(--accent) 8%, var(--ice-deep, var(--ice)));
  }
  .chapter-meta {
    font-weight: 500;
    text-transform: none;
    letter-spacing: 0;
    white-space: nowrap;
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
  .seq-row.connecting {
    opacity: 0.72;
  }
  .seq-row.connecting .code {
    font-size: var(--type-sm);
    font-weight: 500;
    color: var(--edge);
  }
  .seq-row.scored .code {
    font-size: var(--rinkside-seq-code-size);
    font-weight: 650;
    color: var(--ink);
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
  .seq-index {
    flex: 0 0 1.5rem;
    font-size: var(--type-caption);
    font-weight: 700;
    color: var(--edge);
    font-variant-numeric: tabular-nums;
    font-family: var(--font-data, inherit);
    text-align: center;
  }
  .seq-row.active .seq-index {
    color: var(--accent);
  }
  .time {
    flex: 0 0 4.25rem;
    font-size: var(--rinkside-seq-time-size);
    color: var(--edge);
    font-variant-numeric: tabular-nums;
    font-family: var(--font-data, inherit);
    white-space: nowrap;
  }
  .code {
    flex: 1 1 auto;
    min-width: 0;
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
  .notes-badge {
    flex-shrink: 0;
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
    touch-action: manipulation;
  }
  .inline-notes {
    margin: 0;
    padding: 0 var(--space-3) var(--space-2)
      calc(var(--space-3) + 1.5rem + 1.5rem + 4.25rem + var(--space-2) * 3);
    font-size: var(--type-sm);
    color: var(--edge);
    list-style: none;
  }
  .inline-notes li {
    display: flex;
    gap: var(--space-2);
    align-items: baseline;
    margin-bottom: var(--space-1);
  }
  .note-tag {
    flex-shrink: 0;
    font-size: var(--type-caption);
    font-weight: 650;
    text-transform: uppercase;
    letter-spacing: 0.06em;
    color: var(--edge);
  }
  .note-boards .note-tag {
    color: var(--accent);
  }
  @media (prefers-reduced-motion: no-preference) {
    .seq-row {
      transition: background 120ms ease, border-color 120ms ease;
    }
    .inline-notes {
      animation: notes-in 140ms ease;
    }
  }
  @keyframes notes-in {
    from {
      opacity: 0;
    }
    to {
      opacity: 1;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .inline-notes {
      animation: none;
    }
  }
</style>
