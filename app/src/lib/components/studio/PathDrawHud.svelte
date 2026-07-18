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
    savePathDrawSession,
    undoPathDrawPoint,
  } from '../../store'

  let session = $state<import('../../store').PathDrawSession | null>(null)
  let speedMps = $state(5.5)

  pathDrawSession.subscribe((v) => {
    session = v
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
        session.savedPathCurve?.segments?.length ||
        session.savedPath?.length),
  )
</script>

{#if session}
  <!-- svelte-ignore a11y_no_static_element_interactions -->
  <div
    class="hud"
    onclick={(e) => e.stopPropagation()}
    onkeydown={(e) => e.stopPropagation()}
    role="toolbar"
    tabindex="-1"
    aria-label="Path drawing"
  >
    <div class="head">
      <span class="title">Drawing path</span>
      <span class="event data">{session.eventLabel}</span>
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
      <button type="button" class="primary" disabled={!canSave} onclick={savePathDrawSession}>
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
    border-radius: 10px;
    background: rgba(255, 255, 255, 0.94);
    backdrop-filter: blur(16px);
    border: 1px solid rgba(185, 215, 234, 0.6);
    box-shadow: 0 12px 36px rgba(46, 74, 99, 0.2);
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
    background: rgba(230, 83, 0, 0.1);
    border: 1px solid rgba(230, 83, 0, 0.35);
    font-size: 10px;
    color: #9a4500;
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
    border: 1px solid rgba(185, 215, 234, 0.55);
    border-radius: 6px;
    background: rgba(255, 255, 255, 0.5);
    color: var(--ink);
    cursor: pointer;
  }
  button:disabled {
    opacity: 0.45;
    cursor: default;
  }
  button.primary {
    background: rgba(118, 159, 205, 0.28);
    border-color: rgba(118, 159, 205, 0.65);
  }
  button.muted {
    color: var(--edge);
  }
  button:not(:disabled):hover {
    background: rgba(118, 159, 205, 0.18);
  }
</style>
