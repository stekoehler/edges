<script lang="ts">
  import type { ProgramEvent } from '../types'
  import { updateEvent } from '../store'

  interface Props {
    event: ProgramEvent | null
  }

  let { event }: Props = $props()

  function onCodeInput(e: Event) {
    if (!event?.element) return
    const code = (e.target as HTMLInputElement).value
    updateEvent(event.id, { element: { ...event.element, code } })
  }

  function onLabelInput(e: Event) {
    if (!event) return
    updateEvent(event.id, { label: (e.target as HTMLInputElement).value })
  }
</script>

<div class="inspector">
  <div class="seclabel">INSPECTOR</div>
  {#if event}
    <div class="body">
      <div class="code mono">{event.element?.code ?? event.kind}</div>
      <div class="kind">{event.kind}</div>
      <label class="field">
        <span>Label</span>
        <input value={event.label ?? ''} oninput={onLabelInput} />
      </label>
      {#if event.element}
        <label class="field">
          <span>Element code</span>
          <input class="mono" value={event.element.code} oninput={onCodeInput} />
        </label>
      {/if}
      <div class="meta mono">
        t={event.time.startSec}s
        {#if event.time.durationSec !== undefined}
          · Δ{event.time.durationSec}s
        {/if}
        {#if event.path?.length}
          · {event.path.length} path pts
        {/if}
      </div>
      {#if event.entry}
        <div class="state">
          Entry: {event.entry.foot}/{event.entry.edge} @ ({event.entry.pos.x.toFixed(1)}, {event.entry.pos.y.toFixed(1)})
        </div>
      {/if}
      {#if event.exit}
        <div class="state">
          Exit: {event.exit.foot}/{event.exit.edge} @ ({event.exit.pos.x.toFixed(1)}, {event.exit.pos.y.toFixed(1)})
        </div>
      {/if}
    </div>
  {:else}
    <div class="empty">Select an event on the rink or timeline.</div>
  {/if}
</div>

<style>
  .inspector {
    border-top: 1px solid var(--frost);
    background: var(--ice-deep);
    min-height: 160px;
  }
  .seclabel {
    padding: 7px 14px;
    font-size: 10px;
    letter-spacing: 1.5px;
    color: var(--edge);
    border-bottom: 1px solid var(--frost);
  }
  .body {
    padding: 14px 16px;
  }
  .code {
    font-size: 32px;
    font-weight: 600;
    line-height: 1;
  }
  .kind {
    font-size: 11px;
    color: var(--edge);
    margin: 4px 0 12px;
    letter-spacing: 0.5px;
  }
  .field {
    display: block;
    margin-bottom: 10px;
    font-size: 11px;
    color: var(--edge);
  }
  .field input {
    display: block;
    width: 100%;
    margin-top: 4px;
    padding: 6px 8px;
    border: 1px solid var(--frost);
    background: var(--ice);
  }
  .meta, .state {
    font-size: 11px;
    color: var(--edge);
    margin-top: 8px;
  }
  .empty {
    padding: 20px 16px;
    color: var(--edge);
    font-size: 12px;
  }
</style>
