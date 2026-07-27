<script lang="ts">
  import { onDestroy } from 'svelte'
  import { get } from 'svelte/store'
  import { program, setProgramNotes } from '../../store'

  let notesDraft = $state('')
  let notesFocused = $state(false)
  let notesSaveTimer: ReturnType<typeof setTimeout> | undefined

  $effect(() => {
    if (notesFocused) return
    notesDraft = $program?.meta?.notes ?? ''
  })

  onDestroy(() => {
    if (notesSaveTimer) clearTimeout(notesSaveTimer)
    commitNotes()
  })

  function commitNotes() {
    if (notesSaveTimer) {
      clearTimeout(notesSaveTimer)
      notesSaveTimer = undefined
    }
    const stored = get(program)?.meta?.notes ?? ''
    if (notesDraft.trim() === stored.trim()) return
    setProgramNotes(notesDraft)
  }

  function scheduleNotesSave() {
    if (notesSaveTimer) clearTimeout(notesSaveTimer)
    notesSaveTimer = setTimeout(() => {
      notesSaveTimer = undefined
      commitNotes()
    }, 500)
  }
</script>

<label class="context-field context-field--wide program-notes-field">
  <span class="context-field-label--caps">Notes</span>
  <p class="context-form-hint">
    Program-wide notes — ideation and handoff. Use timeline notes for specific moments.
  </p>
  <textarea
    class="ui-textarea"
    rows="4"
    bind:value={notesDraft}
    placeholder="Add program notes…"
    aria-label="Program notes"
    onfocus={() => (notesFocused = true)}
    onblur={() => {
      notesFocused = false
      commitNotes()
    }}
    oninput={scheduleNotesSave}
  ></textarea>
</label>

<style>
  .program-notes-field {
    margin-top: 2px;
  }
  .ui-textarea {
    width: 100%;
    min-width: 0;
    min-height: 4.5rem;
    box-sizing: border-box;
    padding: 5px 7px;
    border: 1px solid var(--border-frost);
    background: var(--surface-pane-muted);
    border-radius: var(--control-radius);
    font-size: var(--type-md);
    line-height: 1.4;
    font-family: inherit;
    color: var(--ink);
    resize: vertical;
  }
  .ui-textarea:focus {
    outline: none;
    border-color: var(--border-accent);
    box-shadow: 0 0 0 2px var(--focus-accent-ring);
  }
  .ui-textarea:focus-visible {
    box-shadow: 0 0 0 2px var(--focus-ring-strong);
  }
</style>
