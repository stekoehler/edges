<script lang="ts">
  import {
    formatPathMetrics,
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

  interface Props {
    embedded?: boolean
  }

  let { embedded = false }: Props = $props()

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

  const footnoteLine = $derived.by(() => {
    const guide = 'Click to add · drag to bend · snaps to anchors'
    const stats = [
      `${pointCount} pt${pointCount === 1 ? '' : 's'}`,
      ...(pathStat ? [formatPathMetrics(pathStat), `${speedMps.toFixed(1)} m/s`] : []),
    ].join(' · ')
    return `${guide} | ${stats}`
  })
</script>

{#if session}
  <!-- svelte-ignore a11y_no_static_element_interactions -->
  <div
    class="hud material-shell-overlay"
    class:embedded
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
    <div class="main-row">
      <div class="anchor-chain" role="status">
        <span class="anchor-pill start">Start · {startLabel}</span>
        {#if !sameAnchor}
          <span class="anchor-arrow">→</span>
          <span class="anchor-pill active">Anchored · {anchorLabel}</span>
        {:else}
          <span class="anchor-pill active solo">Anchored here</span>
        {/if}
      </div>
      <div class="actions">
        <button type="button" class="clear inline-btn btn-error-outline" onclick={cancelPathDrawSession}>
          Cancel
        </button>
        <button type="button" class="add inline-btn btn-affirm" disabled={!canSave} onclick={savePathDrawSession}>
          Save
        </button>
        <button type="button" class="replace inline-btn" disabled={!canUndo} onclick={undoPathDrawPoint}>
          Undo
        </button>
      </div>
    </div>
    <p class="footnote data" role="status">{footnoteLine}</p>
    {#if session.warnings.length}
      <div class="warn" role="status">
        {#each session.warnings as w}
          <div>{w}</div>
        {/each}
      </div>
    {/if}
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
  .hud.embedded {
    position: static;
    left: auto;
    bottom: auto;
    transform: none;
    z-index: auto;
    width: 100%;
    box-sizing: border-box;
    box-shadow: none;
    border-radius: 0;
    border: 0;
    border-bottom: 1px solid var(--border-frost-subtle);
    background: transparent;
    backdrop-filter: none;
    -webkit-backdrop-filter: none;
    flex: 0 0 auto;
    min-height: 0;
    padding: 6px var(--design-tab-pad-x) 5px;
    overflow: hidden;
  }
  .head {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 8px;
    margin-bottom: 4px;
  }
  .hud.embedded .head {
    margin-bottom: 3px;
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
  .hud.embedded .event {
    font-size: 11px;
  }
  .main-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    margin-bottom: 4px;
    min-width: 0;
  }
  .anchor-chain {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 5px;
    flex: 1 1 auto;
    min-width: 0;
  }
  .anchor-pill {
    height: var(--control-height-chip);
    box-sizing: border-box;
    display: inline-flex;
    align-items: center;
    font-size: 9px;
    font-weight: 600;
    letter-spacing: 0.35px;
    padding: 0 8px;
    border-radius: 999px;
    border: 1px solid var(--border-frost-strong);
    background: var(--surface-input-strong);
    color: var(--edge);
    white-space: nowrap;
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
  .anchor-arrow {
    font-size: 10px;
    color: var(--edge);
    opacity: 0.7;
    flex: 0 0 auto;
  }
  .footnote {
    margin: 0;
    font-size: 9px;
    color: var(--edge);
    line-height: 1.25;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .warn {
    margin-top: 4px;
    padding: 5px 7px;
    border-radius: 6px;
    background: var(--surface-warn-medium);
    border: 1px solid var(--border-warn);
    font-size: 9px;
    color: var(--warn);
    line-height: 1.3;
  }
  .actions {
    display: flex;
    flex: 0 0 auto;
    gap: 4px;
    align-items: center;
  }
  .inline-btn {
    height: var(--control-height-button);
    padding: 0 10px;
    font-size: 10px;
    font-weight: 500;
    border-radius: var(--control-radius);
    cursor: pointer;
    flex: 0 0 auto;
    white-space: nowrap;
    font-family: inherit;
    box-sizing: border-box;
    display: inline-flex;
    align-items: center;
    justify-content: center;
  }
  .inline-btn.add:disabled,
  .inline-btn.replace:disabled {
    opacity: 0.4;
    cursor: default;
  }
  .replace {
    border: 1px solid var(--border-frost-strong);
    background: transparent;
    color: var(--edge);
    font-size: 9px;
  }
</style>
