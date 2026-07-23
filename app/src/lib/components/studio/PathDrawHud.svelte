<script lang="ts">
  import {
    formatPathMetrics,
    formatPathMetricsHint,
    pathMetrics,
    pathCurveLengthM,
  } from '../../studio/pathMetrics'
  import {
    cancelPathDrawSession,
    glideSpeedMps,
    pathDrawSession,
    program,
    savePathDrawSession,
    undoPathDrawPoint,
  } from '../../store'
  import {
    pathDrawAnchorLabel,
    pathDrawStartLabel,
  } from '../../studio/pathDrawAnchor'

  let session = $state<import('../../store').PathDrawSession | null>(null)
  let speedMps = $state(5.5)
  let events = $state<import('../../types').ProgramEvent[]>([])

  pathDrawSession.subscribe((v) => {
    session = v
  })
  program.subscribe((doc) => {
    events = doc?.events ?? []
  })
  glideSpeedMps.subscribe((v) => {
    speedMps = v
  })

  const pointCount = $derived(session?.draftSegments.length ?? 0)
  const pathStat = $derived(
    session?.draftSegments.length
      ? pathMetrics(pathCurveLengthM(session.draftSegments), speedMps)
      : null,
  )
  const canUndo = $derived(pointCount > 0)
  const canSave = $derived(
    session != null &&
      (session.draftSegments.length > 0 ||
        Object.values(session.savedByEventId).some(
          (saved) => (saved.pathCurve?.segments?.length ?? 0) > 0 || (saved.path?.length ?? 0) > 0,
        )),
  )
  const startLabel = $derived(
    session ? pathDrawStartLabel(events, session.startEventId) : '—',
  )
  const anchorLabel = $derived(
    session ? pathDrawAnchorLabel(events, session.lastSnapEventId) : '—',
  )
  const sameAnchor = $derived(session != null && session.lastSnapEventId === session.startEventId)
  const hudTitle = $derived(session?.editing ? 'Editing path' : 'Drawing path')
</script>

{#if session}
  <!-- svelte-ignore a11y_no_static_element_interactions -->
  <div
    class="hud material-shell-overlay"
    data-surface="overlay"
    onclick={(e) => e.stopPropagation()}
    onkeydown={(e) => e.stopPropagation()}
    role="toolbar"
    tabindex="-1"
    aria-label={hudTitle}
  >
    <div class="head">
      <span class="title">{hudTitle}</span>
      <span class="event data">{session.eventLabel}</span>
    </div>
    <div class="anchor-chain" role="status">
      <span class="anchor-pill start">Start · {startLabel}</span>
      {#if !sameAnchor}
        <span class="anchor-arrow">→</span>
        <span class="anchor-pill active">Anchored · {anchorLabel}</span>
      {:else}
        <span class="anchor-pill active solo">Anchored here</span>
      {/if}
    </div>
    <p class="hint">Click to add points · drag square handles to bend · snaps to anchors</p>
    {#if session.warnings.length}
      <div class="warn" role="status">
        {#each session.warnings as w}
          <div>{w}</div>
        {/each}
      </div>
    {/if}
    <div class="meta data">
      {pointCount} point{pointCount === 1 ? '' : 's'}
      {#if pathStat}
        · {formatPathMetrics(pathStat)}
      {/if}
    </div>
    {#if pathStat}
      <p class="metrics-hint">{formatPathMetricsHint(speedMps)}</p>
    {/if}
    <div class="actions">
      <button type="button" class="primary btn-affirm" disabled={!canSave} onclick={savePathDrawSession}>
        Save path
      </button>
      <button type="button" disabled={!canUndo} onclick={undoPathDrawPoint}>Undo</button>
      <button type="button" class="muted" onclick={cancelPathDrawSession}>Cancel</button>
    </div>
  </div>
{/if}

<style>
  .hud {
    position: absolute;
    left: 50%;
    bottom: 16px;
    transform: translateX(-50%);
    z-index: 50;
    width: min(360px, calc(100% - 32px));
    padding: 10px 12px;
    border-radius: var(--material-pane-radius);
    background: var(--surface-popover);
    backdrop-filter: blur(var(--glass-blur)) saturate(var(--glass-saturation));
    -webkit-backdrop-filter: blur(var(--glass-blur)) saturate(var(--glass-saturation));
    border: 1px solid var(--border-frost-emphasis);
    box-shadow: var(--shadow-ink);
  }
  .head {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 8px;
    margin-bottom: 4px;
  }
  .title {
    font-size: 9px;
    font-weight: 600;
    letter-spacing: 1.1px;
    text-transform: uppercase;
    color: var(--edge);
  }
  .event {
    font-size: 13px;
    font-weight: 500;
    color: var(--ink);
  }
  .anchor-chain {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px;
    margin-bottom: 6px;
  }
  .anchor-pill {
    font-size: 9px;
    font-weight: 600;
    letter-spacing: 0.35px;
    padding: 3px 8px;
    border-radius: 999px;
    border: 1px solid var(--border-frost-strong);
    background: var(--surface-input-strong);
    color: var(--edge);
  }
  .anchor-pill.start {
    border-color: var(--border-forest-muted);
    color: var(--accent-forest);
    background: var(--surface-forest-muted);
  }
  .anchor-pill.active {
    border-color: var(--border-teal);
    color: var(--accent-teal);
    background: var(--surface-teal-light);
  }
  .anchor-pill.solo {
    margin-left: 0;
  }
  .anchor-arrow {
    font-size: 10px;
    color: var(--edge);
    opacity: 0.7;
  }
  .hint {
    margin: 0 0 8px;
    font-size: 10px;
    color: var(--edge);
    line-height: 1.35;
  }
  .warn {
    margin-bottom: 8px;
    padding: 6px 8px;
    border-radius: 6px;
    background: var(--surface-warn-medium);
    border: 1px solid var(--border-warn);
    font-size: 10px;
    color: var(--warn);
    line-height: 1.35;
  }
  .meta {
    font-size: 9px;
    color: var(--edge);
    margin-bottom: 4px;
  }
  .metrics-hint {
    margin: 0 0 8px;
    font-size: 8px;
    color: var(--edge);
    opacity: 0.85;
  }
  .actions {
    display: flex;
    gap: 6px;
  }
  button {
    flex: 1;
    padding: 7px 10px;
    font-size: 10px;
    font-weight: 500;
    border: 1px solid var(--border-frost);
    border-radius: 6px;
    background: var(--surface-input-muted);
    color: var(--ink);
    cursor: pointer;
  }
  button:disabled {
    opacity: 0.45;
    cursor: default;
  }
  button.primary {
    /* uses .btn-affirm from app.css */
  }
  button.muted {
    color: var(--edge);
  }
  button:not(:disabled):not(.btn-affirm):hover {
    background: var(--hover-accent);
  }
</style>
