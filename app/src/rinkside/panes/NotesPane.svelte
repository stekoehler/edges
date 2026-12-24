<script lang="ts">
  import {
    appendBoardsNote,
    BoardsNoteError,
    type BoardsNoteKind,
  } from '../../lib/document/domains/boardsNotesControl'
  import {
    boardsNoteEventLabel,
    boardsNoteKind,
    formatBoardsNotesForShare,
  } from '../../lib/document/read'
  import { formatTimecodeSec } from '../../lib/studio/transportTime'
  import type { PaneSlotLayout } from '../layout/paneSlotLayout'
  import type { RinksideProjectionSnapshot } from '../projection'
  import RinksidePaneFrame from '../RinksidePaneFrame.svelte'

  interface Props {
    snapshot: RinksideProjectionSnapshot
    layout: PaneSlotLayout
  }

  let { snapshot, layout }: Props = $props()

  let noteKind = $state<BoardsNoteKind>('timestamped')
  let draft = $state('')
  let statusMessage = $state('')
  let fieldError = $state<string | null>(null)
  let fieldId = 'rinkside-live-note-field'
  let errorId = 'rinkside-live-note-error'

  const hasHandoff = $derived(Boolean(snapshot.notes?.trim()))
  const hasSession = $derived(snapshot.boardsLiveNotes.length > 0)
  let shareStatus = $state('')

  async function shareNotes() {
    const text = formatBoardsNotesForShare(snapshot.doc, formatTimecodeSec)
    if (!text) return
    if (navigator.share) {
      try {
        await navigator.share({ title: 'Rinkside session notes', text })
        shareStatus = 'Shared'
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') return
        shareStatus = await copyToClipboard(text)
      }
      return
    }
    shareStatus = await copyToClipboard(text)
  }

  async function copyToClipboard(text: string): Promise<string> {
    try {
      await navigator.clipboard.writeText(text)
      return 'Copied to clipboard'
    } catch {
      return 'Could not share or copy notes'
    }
  }
  const timedHint = $derived(
    noteKind === 'timestamped'
      ? snapshot.activeEventLabel !== '—'
        ? `Attaching to ${snapshot.activeEventLabel} at ${formatTimecodeSec(snapshot.playheadSec)}`
        : `At ${formatTimecodeSec(snapshot.playheadSec)}`
      : null,
  )

  function selectKind(kind: BoardsNoteKind) {
    noteKind = kind
    fieldError = null
  }

  async function submitNote() {
    fieldError = null
    if (!snapshot.doc) return
    try {
      await appendBoardsNote({
        kind: noteKind,
        body: draft,
        atSec: snapshot.playheadSec,
        eventId: snapshot.activeEvent?.id,
      })
      draft = ''
      statusMessage =
        noteKind === 'timestamped'
          ? `Timestamped note added at ${formatTimecodeSec(snapshot.playheadSec)}`
          : 'General note added'
    } catch (err) {
      const message = err instanceof BoardsNoteError ? err.message : 'Could not add note'
      fieldError = message
      statusMessage = message
    }
  }

  function onFieldKeydown(event: KeyboardEvent) {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault()
      submitNote()
    }
  }
</script>

<RinksidePaneFrame title="Notes" paneId="notes" {layout} scroll="none">
  {#if !snapshot.doc}
    <p class="empty">Load a program to capture session notes.</p>
  {:else}
    <div class="notes-shell">
      <div class="notes-scroll">
        {#if hasHandoff}
          <section class="notes-section" aria-labelledby="program-notes-heading">
            <h3 class="section-label" id="program-notes-heading">Program notes</h3>
            <p class="handoff-body">{snapshot.notes}</p>
          </section>
        {/if}

        <section class="notes-section" aria-labelledby="session-notes-heading">
          <div class="session-header">
            <h3 class="section-label" id="session-notes-heading">Session notes</h3>
            {#if hasSession}
              <button type="button" class="share-btn" onclick={shareNotes}>Share notes</button>
            {/if}
          </div>
          {#if shareStatus}
            <p class="share-status" aria-live="polite">{shareStatus}</p>
          {/if}
          {#if !hasSession}
            <p class="empty inline-empty">No session notes yet.</p>
          {:else}
            <ul class="session-list">
              {#each snapshot.boardsLiveNotes as note (note.id)}
                {@const kind = boardsNoteKind(note)}
                {@const eventLabel = boardsNoteEventLabel(snapshot.doc, note)}
                <li class="session-row" class:timed={kind === 'timestamped'}>
                  <span class="session-body">
                    {#if kind === 'timestamped' && note.anchor.atSec != null}
                      <span class="time data">{formatTimecodeSec(note.anchor.atSec)}</span>
                    {:else}
                      <span class="kind-tag">General</span>
                    {/if}
                    <span class="body-text">{note.body}</span>
                  </span>
                  {#if eventLabel}
                    <span class="event-tag">{eventLabel}</span>
                  {/if}
                </li>
              {/each}
            </ul>
          {/if}
        </section>
      </div>

      <form class="compose" onsubmit={(e) => { e.preventDefault(); submitNote() }}>
        <div class="compose-meta">
          <fieldset class="kind-picker">
            <legend class="sr-only">Note type</legend>
            <button
              type="button"
              class="kind-chip"
              class:selected={noteKind === 'timestamped'}
              aria-pressed={noteKind === 'timestamped'}
              onclick={() => selectKind('timestamped')}
            >
              Timestamped
            </button>
            <button
              type="button"
              class="kind-chip"
              class:selected={noteKind === 'general'}
              aria-pressed={noteKind === 'general'}
              onclick={() => selectKind('general')}
            >
              General
            </button>
          </fieldset>
          {#if timedHint && noteKind === 'timestamped'}
            <span class="timed-hint data">{timedHint}</span>
          {/if}
        </div>

        <label class="field-label" for={fieldId}>Note</label>
        <textarea
          id={fieldId}
          class="note-field"
          class:invalid={fieldError != null}
          rows="2"
          placeholder={noteKind === 'timestamped' ? 'Note at current position…' : 'General session note…'}
          bind:value={draft}
          aria-describedby={fieldError ? errorId : undefined}
          onkeydown={onFieldKeydown}
        ></textarea>
        {#if fieldError}
          <p class="field-error" id={errorId} role="alert">{fieldError}</p>
        {/if}

        <div class="compose-actions">
          <button type="submit" class="add-btn" disabled={!draft.trim()}>
            Add note
          </button>
        </div>
      </form>

      <p class="sr-only" aria-live="polite">{statusMessage}</p>
    </div>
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
  .inline-empty {
    padding: 0 0 var(--space-2);
  }
  .notes-shell {
    display: flex;
    flex-direction: column;
    height: 100%;
    min-height: 0;
  }
  .notes-scroll {
    flex: 1;
    min-height: 0;
    overflow: auto;
    -webkit-overflow-scrolling: touch;
    overscroll-behavior: contain;
    touch-action: pan-y;
    padding: var(--space-2) var(--space-3);
  }
  .notes-section + .notes-section {
    margin-top: var(--space-3);
    padding-top: var(--space-2);
    border-top: 1px solid color-mix(in oklab, var(--frost, var(--ink)) 22%, transparent);
  }
  .section-label {
    margin: 0 0 var(--space-2);
    font-size: var(--type-caption);
    font-weight: 650;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    color: var(--edge);
  }
  .session-header {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: var(--space-2);
  }
  .session-header .section-label {
    margin: 0 0 var(--space-2);
  }
  .share-btn {
    flex-shrink: 0;
    min-height: 1.75rem;
    padding: 0 var(--space-2);
    border: 1px solid color-mix(in oklab, var(--ink) 16%, transparent);
    border-radius: calc(var(--control-radius) - 2px);
    background: transparent;
    color: var(--edge);
    font: inherit;
    font-size: var(--type-caption);
    font-weight: 600;
    cursor: pointer;
    touch-action: manipulation;
  }
  .share-status {
    margin: 0 0 var(--space-2);
    font-size: var(--type-caption);
    color: var(--edge);
  }
  .handoff-body {
    margin: 0;
    font-size: var(--type-sm);
    line-height: 1.55;
    white-space: pre-wrap;
    color: var(--ink);
  }
  .session-list {
    margin: 0;
    padding: 0;
    list-style: none;
  }
  .session-row {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: var(--space-2);
    padding: var(--space-2) 0;
    border-bottom: 1px solid color-mix(in oklab, var(--frost, var(--ink)) 18%, transparent);
  }
  .session-body {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
  .time {
    font-size: var(--type-caption);
    color: var(--edge);
    font-variant-numeric: tabular-nums;
  }
  .kind-tag {
    font-size: var(--type-caption);
    font-weight: 600;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: var(--edge);
  }
  .body-text {
    font-size: var(--type-sm);
    line-height: 1.45;
    white-space: pre-wrap;
    color: var(--ink);
  }
  .event-tag {
    flex-shrink: 0;
    font-size: var(--type-caption);
    font-weight: 600;
    color: var(--accent);
    padding: 2px var(--space-1);
    border-radius: calc(var(--control-radius) - 2px);
    background: color-mix(in oklab, var(--accent) 10%, transparent);
  }
  .compose {
    flex-shrink: 0;
    margin: 0;
    padding: var(--space-2) var(--space-3) var(--space-3);
    border-top: 1px solid var(--material-pane-header-divider, var(--border-frost-subtle));
    background: color-mix(in oklab, var(--ice-deep, var(--ice)) 92%, transparent);
  }
  .compose-meta {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-2);
    margin-bottom: var(--space-2);
    min-width: 0;
  }
  .kind-picker {
    margin: 0;
    padding: 2px;
    border: 1px solid color-mix(in oklab, var(--ink) 12%, transparent);
    border-radius: calc(var(--control-radius) - 2px);
    background: color-mix(in oklab, var(--ice) 70%, transparent);
    display: inline-flex;
    flex-shrink: 0;
    gap: 0;
  }
  .kind-chip {
    min-height: 2rem;
    padding: 0 0.65rem;
    border: none;
    border-radius: calc(var(--control-radius) - 4px);
    background: transparent;
    color: var(--edge);
    font: inherit;
    font-size: var(--type-caption);
    font-weight: 600;
    letter-spacing: 0.02em;
    line-height: 1.2;
    white-space: nowrap;
    cursor: pointer;
    touch-action: manipulation;
  }
  .kind-chip.selected {
    background: color-mix(in oklab, var(--accent) 14%, var(--ice));
    color: var(--ink);
    box-shadow: inset 0 0 0 1px color-mix(in oklab, var(--accent) 28%, transparent);
  }
  .timed-hint {
    margin: 0;
    font-size: var(--type-caption);
    color: var(--edge);
    text-align: right;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    min-width: 0;
  }
  .field-label {
    display: block;
    margin-bottom: var(--space-1);
    font-size: var(--type-sm);
    font-weight: 600;
    color: var(--ink);
  }
  .note-field {
    width: 100%;
    box-sizing: border-box;
    min-height: 4.5rem;
    padding: var(--space-2);
    border-radius: var(--control-radius);
    border: 1px solid color-mix(in oklab, var(--ink) 16%, transparent);
    background: var(--ice);
    color: var(--ink);
    font: inherit;
    font-size: var(--type-sm);
    line-height: 1.45;
    resize: vertical;
  }
  .note-field:focus-visible {
    outline: none;
    box-shadow: 0 0 0 2px var(--focus-ring-color, var(--accent));
  }
  .note-field.invalid {
    border-color: color-mix(in oklab, var(--ember, #e65300) 55%, var(--ink));
  }
  .field-error {
    margin: var(--space-1) 0 0;
    font-size: var(--type-caption);
    color: var(--ember, #e65300);
  }
  .compose-actions {
    display: flex;
    justify-content: flex-end;
    margin-top: var(--space-2);
  }
  .add-btn {
    min-height: 2.5rem;
    padding: 0 var(--space-3);
    border-radius: var(--control-radius);
    border: 1px solid color-mix(in oklab, var(--accent) 40%, var(--ink));
    background: color-mix(in oklab, var(--accent) 14%, var(--ice));
    color: var(--accent);
    font: inherit;
    font-size: var(--type-sm);
    font-weight: 600;
    cursor: pointer;
    touch-action: manipulation;
  }
  .add-btn:disabled {
    opacity: 0.45;
    cursor: default;
  }
  .sr-only {
    position: absolute;
    width: 1px;
    height: 1px;
    padding: 0;
    margin: -1px;
    overflow: hidden;
    clip: rect(0, 0, 0, 0);
    white-space: nowrap;
    border: 0;
  }
</style>
