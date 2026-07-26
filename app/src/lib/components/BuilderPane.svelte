<script lang="ts">
  import ElementBuilder from './design/ElementBuilder.svelte'
  import ElementEditor from './design/ElementEditor.svelte'
  import ExpressionBuilder from './design/ExpressionBuilder.svelte'
  import PathDrawHud from './studio/PathDrawHud.svelte'
  import PcsTab from './design/PcsTab.svelte'
  import RosterTab from './design/RosterTab.svelte'
  import type { ProgramDocument } from '../types'
  import {
    EXPRESSION_SECTION_HINTS,
    type ExpressionBuildDetail,
    type ExpressionSection,
  } from '../data/expressions'
  import {
    builderPaneRequest,
    builderPreview,
    builderReplaceTargetId,
    clearBuilderReplace,
    disarmPathDrawSession,
    programDesignSpeedMps,
    placementAnchorPos,
    placementPhysicsHint,
    program,
    setBuilderPreview,
    type BuilderReplaceTab,
  } from '../store'
  import { physicsHintClass, validateComboInternalLegs, type PlacementPhysicsHint } from '../studio/placementPhysics'
  import { eventPathMetrics, formatPathMetrics } from '../studio/pathMetrics'
  import type { BuilderMode, PlacementPayload } from '../studio/placement'
  import { designEditTitle, isDesignEditable } from '../studio/designEdit'
  import { untrack } from 'svelte'

  interface Props {
    selected?: string | null
    pathDrawing?: boolean
    onTogglePathDraw?: () => void
  }

  let { selected = null, pathDrawing = false, onTogglePathDraw }: Props = $props()

  type Tab = 'edit' | 'roster' | 'jump' | 'spin' | 'step' | 'theatrical' | 'pcs'

  const TAB_FOOTNOTES: Record<Tab, string> = {
    edit: 'Changes apply to the selected event.',
    roster: 'Athlete repertoire — click a chip to stage; with a selection, click again to apply.',
    jump: 'Build a jump or combination, then Stage onto the rink or timeline.',
    spin: 'Set spin features and level, then Stage or Replace.',
    step: 'Seq — step sequences with level; Detail — turns and step movements.',
    theatrical: '',
    pcs: 'Program component scores — manual overrides persist in the document.',
  }
  let activeTab = $state<Tab>('jump')
  let statusMsg = $state('')
  let expressionSection = $state<ExpressionSection>('moves')
  let physicsHint = $state<PlacementPhysicsHint | null>(null)
  let speedMps = $state(5.5)
  let anchorActive = $state(false)

  programDesignSpeedMps.subscribe((v) => {
    speedMps = v
  })
  placementAnchorPos.subscribe((v) => {
    anchorActive = v != null
  })

  builderPaneRequest.subscribe((req) => {
    if (req?.tab === 'roster') chooseTab('roster')
  })
  let doc = $state<ProgramDocument | null>(null)
  let replaceTargetId = $state<string | null>(null)
  let builderPreviewPayload = $state<PlacementPayload | null>(null)

  program.subscribe((v) => {
    doc = v
  })
  builderReplaceTargetId.subscribe((v) => {
    replaceTargetId = v
  })
  builderPreview.subscribe((v) => {
    builderPreviewPayload = v
  })

  const selectedEvent = $derived(
    selected && doc ? (doc.events.find((e) => e.id === selected) ?? null) : null,
  )
  const editableEvent = $derived(
    selectedEvent && isDesignEditable(selectedEvent) ? selectedEvent : null,
  )

  let lastAutoEditFor = $state<string | null>(null)
  let statusTimer: ReturnType<typeof setTimeout> | undefined

  function flashPathAutosaved() {
    statusMsg = 'Path autosaved'
    if (statusTimer) clearTimeout(statusTimer)
    statusTimer = setTimeout(() => {
      statusMsg = ''
      statusTimer = undefined
    }, 3000)
  }

  function disarmPathDrawForTabSwitch() {
    if (!pathDrawing) return
    const result = disarmPathDrawSession()
    if (result === 'saved') flashPathAutosaved()
  }

  function switchDesignTab(next: Tab) {
    if (pathDrawing && next !== activeTab) disarmPathDrawForTabSwitch()
    if (next === 'edit' && replaceTargetId) clearBuilderReplace()
    activeTab = next
  }

  function chooseTab(next: Tab) {
    switchDesignTab(next)
  }

  function onReplaceArm(tab: BuilderReplaceTab) {
    switchDesignTab(tab)
  }

  function cancelReplace() {
    clearBuilderReplace()
    switchDesignTab('edit')
  }

  $effect(() => {
    const id = selected
    if (id === lastAutoEditFor) return
    lastAutoEditFor = id
    if (!id) return
    untrack(() => {
      const d = doc
      if (!d) return
      const ev = d.events.find((e) => e.id === id)
      if (ev && isDesignEditable(ev)) switchDesignTab('edit')
    })
  })

  placementPhysicsHint.subscribe((v) => {
    physicsHint = v
  })

  $effect(() => {
    if (activeTab === 'pcs' || activeTab === 'edit' || activeTab === 'roster') {
      setBuilderPreview(null)
    }
  })

  function onBuilt(detail: { code: string; replaced?: boolean }) {
    if (detail.replaced) {
      clearBuilderReplace()
      activeTab = 'edit'
    }
    statusMsg = detail.code
      ? detail.replaced
        ? `Replaced ${detail.code}`
        : `Built ${detail.code}`
      : ''
    setTimeout(() => {
      statusMsg = ''
    }, 2200)
  }

  function onPreview(code: string) {
    if (activeTab !== 'pcs' && activeTab !== 'theatrical' && code) {
      setBuilderPreview({ code, mode: activeTab as BuilderMode })
    } else if (activeTab !== 'pcs' && activeTab !== 'theatrical') {
      setBuilderPreview(null)
    }
  }

  function onExpressionPreview(detail: ExpressionBuildDetail | null) {
    if (!detail) {
      setBuilderPreview(null)
      return
    }
    setBuilderPreview({
      code: detail.code,
      mode: detail.mode,
      expressionId: detail.expressionId,
      durationSec: detail.durationSec,
      theatrical:
        detail.mode === 'theatrical'
          ? { intent: detail.expressionId, focus: detail.focus, durationSec: detail.durationSec }
          : undefined,
    })
  }
  function onRosterPicked(detail: { code: string; applied: boolean; placed?: boolean }) {
    statusMsg = detail.placed
      ? `Placed ${detail.code}`
      : detail.applied
        ? `Applied ${detail.code}`
        : `Staged ${detail.code}`
    setTimeout(() => {
      statusMsg = ''
    }, 2200)
  }

  const replaceTargetEvent = $derived(
    replaceTargetId && doc ? (doc.events.find((e) => e.id === replaceTargetId) ?? null) : null,
  )
  const replaceFromLabel = $derived(
    replaceTargetEvent ? designEditTitle(replaceTargetEvent) : '',
  )
  const replacePreviewCode = $derived.by(() => {
    if (!replaceTargetId || !builderPreviewPayload?.code?.trim()) return null
    return builderPreviewPayload.code.trim()
  })

  const tabFootnote = $derived.by(() => {
    if (pathDrawing) {
      return { message: '', class: 'physics-info' }
    }
    if (anchorActive) {
      return {
        message: 'Placing at marked spot on ice — pick from Roster or Stage below',
        class: 'physics-info',
      }
    }
    if (replaceTargetId && replaceTargetEvent) {
      const message = replacePreviewCode
        ? `${replaceFromLabel} → ${replacePreviewCode} — click Replace`
        : `Replacing ${replaceFromLabel} — pick type and build, then Replace`
      return {
        message,
        class: replacePreviewCode ? 'replace-ready' : 'physics-info',
      }
    }
    if (activeTab === 'jump' && builderPreviewPayload?.mode === 'jump') {
      const code = builderPreviewPayload.code?.trim()
      if (code?.includes('+')) {
        const comboHint = validateComboInternalLegs(code)
        if (comboHint) {
          return {
            message: comboHint.message,
            class: physicsHintClass(comboHint.severity),
          }
        }
      }
    }
    if (activeTab === 'jump' && physicsHint) {
      return {
        message: physicsHint.message,
        class: physicsHintClass(physicsHint.severity),
      }
    }
    if (activeTab === 'theatrical') {
      return { message: EXPRESSION_SECTION_HINTS[expressionSection], class: 'physics-info' }
    }
    if (activeTab === 'edit' && editableEvent) {
      const pathStat = eventPathMetrics(editableEvent, speedMps)
      if (pathStat) {
        return {
          message: `Path · ${formatPathMetrics(pathStat)}`,
          class: 'physics-info',
        }
      }
    }
    if (activeTab === 'edit' && !editableEvent) {
      return { message: '', class: 'physics-info' }
    }
    return { message: TAB_FOOTNOTES[activeTab], class: 'physics-info' }
  })
</script>

<div class="builder-pane pane-fill">
  <div class="bar material-shell-chrome" data-surface="chrome">
    <div class="tabs">
      <button
        type="button"
        class:active={activeTab === 'edit'}
        class:has-selection={!!editableEvent}
        onclick={() => chooseTab('edit')}
      >
        Edit
      </button>
      <button
        type="button"
        class:active={activeTab === 'roster'}
        onclick={() => chooseTab('roster')}
      >
        Roster
      </button>
      <span class="tab-sep" aria-hidden="true"></span>
      <button type="button" class:active={activeTab === 'jump'} onclick={() => chooseTab('jump')}>Jumps</button>
      <button type="button" class:active={activeTab === 'spin'} onclick={() => chooseTab('spin')}>Spins</button>
      <button type="button" class:active={activeTab === 'step'} onclick={() => chooseTab('step')}>Steps</button>
      <button type="button" class:active={activeTab === 'theatrical'} onclick={() => chooseTab('theatrical')}>
        Expression
      </button>
      <span class="tab-sep" aria-hidden="true"></span>
      <button type="button" class:active={activeTab === 'pcs'} onclick={() => chooseTab('pcs')}>PCS</button>
    </div>
    <div class="bar-end">
      <div class="bar-controls">
        {#if replaceTargetId && replaceTargetEvent}
          <div class="replace-bar" role="status" aria-label="Replace mode active">
            <span class="replace-chip data" title="Element swap in progress">
              ↻ Replacing {replaceFromLabel}
            </span>
            <button type="button" class="cancel-replace" onclick={cancelReplace}>Cancel</button>
          </div>
        {/if}
        {#if onTogglePathDraw}
          <button
            type="button"
            class="draw-path"
            class:active={pathDrawing}
            disabled={!selected}
            onclick={onTogglePathDraw}
            title="Draw blade path for selected event (draft until Save)"
          >
            {pathDrawing ? 'Cancel draw' : 'Draw path'}
          </button>
        {/if}
      </div>
      {#if statusMsg}
        <span class="status data">{statusMsg}</span>
      {/if}
    </div>
  </div>

  <div class="tab-body design-tab-body">
    <div class="tab-main design-tab-main">
      {#if pathDrawing}
        <PathDrawHud embedded />
      {:else if activeTab === 'edit'}
        {#if editableEvent && doc}
          <ElementEditor {doc} event={editableEvent} onReplaceArm={onReplaceArm} />
        {:else}
          <p class="edit-empty-hint">
            Select an element, turn, or expression on the rink, timeline, or protocol table.
          </p>
        {/if}
      {:else if activeTab === 'roster'}
        <RosterTab {selected} onPicked={onRosterPicked} />
      {:else if activeTab === 'pcs'}
        <PcsTab compact />
      {:else if activeTab === 'theatrical'}
        <ExpressionBuilder
          {selected}
          replaceTargetId={replaceTargetId}
          horizontal
          bind:section={expressionSection}
          onBuilt={onBuilt}
          onPreview={onExpressionPreview}
        />
      {:else}
        <ElementBuilder
          {selected}
          replaceTargetId={replaceTargetId}
          mode={activeTab}
          horizontal
          showModeTabs={false}
          onBuilt={onBuilt}
          onPreview={onPreview}
        />
      {/if}
    </div>
    <div class="tab-foot design-tab-foot" class:collapsed={!tabFootnote.message}>
      <p class="tab-footnote design-tab-footnote {tabFootnote.class}">{tabFootnote.message}</p>
    </div>
  </div>
</div>

<style>
  .builder-pane {
    overflow: hidden;
    display: flex;
    flex-direction: column;
    min-width: 0;
  }
  .bar {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 0 10px;
    flex: 0 0 var(--design-bar-height);
    height: var(--design-bar-height);
    box-sizing: border-box;
    flex-wrap: nowrap;
    border-bottom: 1px solid var(--material-chrome-inset-divider, var(--border-frost-subtle));
    min-width: 0;
  }
  .tabs {
    display: flex;
    align-items: center;
    gap: 4px;
    flex: 1 1 auto;
    min-width: 0;
    overflow-x: auto;
    flex-wrap: nowrap;
    height: 100%;
    position: relative;
    z-index: 2;
  }
  .tabs button {
    padding: 5px 10px;
    font-size: var(--type-caption);
    font-weight: 500;
    letter-spacing: 0.8px;
    text-transform: uppercase;
    color: var(--edge);
    background: transparent;
    border: 1px solid transparent;
    border-radius: var(--control-radius);
    cursor: pointer;
  }
  .tabs button.active {
    color: var(--ink);
    border-color: var(--border-frost);
    background: var(--surface-input);
  }
  .tabs button.has-selection:not(.active) {
    color: var(--accent-slate);
    border-color: var(--border-accent);
    background: var(--surface-accent-soft);
  }
  .tab-sep {
    width: 1px;
    height: 18px;
    background: var(--surface-frost);
    margin: 0 4px;
  }
  .draw-path {
    padding: 0 10px;
    font-size: var(--type-caption);
    font-weight: 500;
    letter-spacing: 0.6px;
    text-transform: uppercase;
    color: var(--edge);
    background: transparent;
    border: 1px solid var(--border-frost-medium);
    cursor: pointer;
    flex-shrink: 0;
  }
  .draw-path.active {
    color: var(--ink);
    background: var(--surface-accent-soft);
    border-color: var(--active-accent-border);
  }
  .draw-path:disabled {
    opacity: 0.4;
    cursor: not-allowed;
  }
  .bar-end {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-left: auto;
    flex: 0 0 auto;
    min-width: 0;
  }
  .bar-controls {
    display: flex;
    align-items: center;
    gap: 4px;
    flex-shrink: 1;
    min-width: 0;
  }
  .replace-bar {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    flex-shrink: 1;
    min-width: 0;
    max-width: 100%;
  }
  .replace-chip,
  .cancel-replace,
  .draw-path {
    height: var(--control-height-chip);
    box-sizing: border-box;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    border-radius: var(--control-radius);
    font-family: inherit;
    white-space: nowrap;
  }
  .replace-chip {
    font-size: var(--type-caption);
    font-weight: 600;
    letter-spacing: 0.3px;
    color: var(--ink);
    padding: 0 8px;
    border: 1px solid var(--border-accent);
    background: var(--surface-accent-muted);
    overflow: hidden;
    text-overflow: ellipsis;
    min-width: 0;
    flex: 1 1 auto;
    max-width: 160px;
  }
  .cancel-replace {
    flex: 0 0 auto;
    padding: 0 8px;
    border: 1px solid var(--border-frost);
    background: var(--surface-input);
    font-size: var(--type-caption);
    font-weight: 500;
    letter-spacing: 0.4px;
    text-transform: uppercase;
    color: var(--edge);
    cursor: pointer;
  }
  .cancel-replace:hover {
    color: var(--ink);
    border-color: var(--border-accent);
    background: var(--hover-accent-subtle);
  }
  .status {
    font-size: var(--type-caption);
    color: var(--accent);
    white-space: nowrap;
    flex: 0 0 auto;
  }
  .edit-empty-hint {
    margin: 0;
    padding: var(--design-tab-pad-y) var(--design-tab-pad-x);
    font-size: var(--type-caption);
    line-height: 1.25;
    color: var(--edge);
  }
  .tab-foot.collapsed {
    flex: 0 0 0;
    min-height: 0;
    padding: 0;
    border-top: none;
    overflow: hidden;
  }
  :global(.design-tab-footnote.replace-ready) {
    color: var(--ink);
    font-weight: 500;
  }
</style>
