<script lang="ts">
  import type { Snippet } from 'svelte'
  import InfiniteCanvas from './InfiniteCanvas.svelte'
  import FloatingPane from './FloatingPane.svelte'
  import DockSplitter from './DockSplitter.svelte'
  import { studioMaterialShellMount } from '../../studio/studioMaterialShellMount'
  import {
    applySplitDrag,
    dockGridStyle,
    resolveDockGrid,
    splitterHidden,
    toggleMinimized,
    type DockLayoutState,
    type DockSplitId,
  } from '../../studio/dockLayout'
  import type { PaneId } from '../../studio/layout'

  interface Props {
    dockState: DockLayoutState
    studioW: number
    studioH: number
    onDockChange: (state: DockLayoutState) => void
    athlete: Snippet
    builder: Snippet
    protocol: Snippet
    timeline: Snippet
    timelineHeaderStart?: Snippet
    timelineHeaderEnd?: Snippet
    canvas: Snippet
  }

  let {
    dockState,
    studioW,
    studioH,
    onDockChange,
    athlete,
    builder,
    protocol,
    timeline,
    timelineHeaderStart,
    timelineHeaderEnd,
    canvas,
  }: Props = $props()

  const grid = $derived(resolveDockGrid(dockState, studioW, studioH))
  const gridStyle = $derived(dockGridStyle(dockState, studioW, studioH))

  function toggleMinimize(id: PaneId) {
    onDockChange(toggleMinimized(dockState, id))
  }

  function onSplitDrag(split: DockSplitId, delta: number) {
    onDockChange(applySplitDrag(dockState, split, delta, studioW, studioH))
  }

  function splitLeft() {
    return grid.leftPx
  }
  function splitRight() {
    return studioW - grid.rightPx
  }
  function splitBuilder() {
    return grid.builderPx
  }
  function splitTimeline() {
    return studioH - grid.timelinePx
  }
</script>

<div class="studio docked" style={gridStyle} use:studioMaterialShellMount>
  <FloatingPane
    title="Context"
    layoutMode="docked"
    gridArea="athlete"
    minimized={dockState.minimized.athlete}
    dockCorners={['tl']}
    collapseAxis="left"
    stripEdge="left"
    onToggleMinimize={() => toggleMinimize('athlete')}
  >
    {@render athlete()}
  </FloatingPane>

  <FloatingPane
    title="Design"
    layoutMode="docked"
    gridArea="builder"
    minimized={dockState.minimized.builder}
    collapseAxis="up"
    onToggleMinimize={() => toggleMinimize('builder')}
  >
    {@render builder()}
  </FloatingPane>

  <div class="canvas-cell">
    <InfiniteCanvas centerInCell>
      {@render canvas()}
    </InfiniteCanvas>
  </div>

  <FloatingPane
    title="Protocol"
    layoutMode="docked"
    gridArea="protocol"
    minimized={dockState.minimized.protocol}
    dockCorners={['tr']}
    collapseAxis="right"
    stripEdge="right"
    onToggleMinimize={() => toggleMinimize('protocol')}
  >
    {@render protocol()}
  </FloatingPane>

  <FloatingPane
    title="Timeline"
    layoutMode="docked"
    gridArea="timeline"
    minimized={dockState.minimized.timeline}
    dockCorners={['bl', 'br']}
    collapseAxis="down"
    onToggleMinimize={() => toggleMinimize('timeline')}
    headerStart={timelineHeaderStart}
    headerEnd={timelineHeaderEnd}
  >
    {@render timeline()}
  </FloatingPane>

  <DockSplitter
    axis="vertical"
    position={splitLeft()}
    span={studioH - grid.timelinePx}
    hidden={splitterHidden(dockState, 'left')}
    onDrag={(d) => onSplitDrag('left', d)}
  />
  <DockSplitter
    axis="vertical"
    position={splitRight()}
    span={studioH - grid.timelinePx}
    hidden={splitterHidden(dockState, 'right')}
    onDrag={(d) => onSplitDrag('right', d)}
  />
  <DockSplitter
    axis="horizontal"
    position={splitBuilder()}
    span={studioW}
    hidden={splitterHidden(dockState, 'builder')}
    onDrag={(d) => onSplitDrag('builder', d)}
  />
  <DockSplitter
    axis="horizontal"
    position={splitTimeline()}
    span={studioW}
    hidden={splitterHidden(dockState, 'timeline')}
    onDrag={(d) => onSplitDrag('timeline', d)}
  />
</div>

<style>
  .studio.docked {
    position: relative;
    flex: 1;
    width: 100%;
    height: 100%;
    min-height: 0;
    display: grid;
    grid-template-columns: var(--dock-left) 1fr var(--dock-right);
    grid-template-rows: var(--dock-builder) 1fr var(--dock-timeline);
    grid-template-areas:
      'athlete builder protocol'
      'athlete canvas protocol'
      'timeline timeline timeline';
    gap: 0;
    overflow: hidden;
    transition:
      grid-template-columns var(--pane-collapse-duration) var(--pane-collapse-ease),
      grid-template-rows var(--pane-collapse-duration) var(--pane-collapse-ease);
  }
  .canvas-cell {
    grid-area: canvas;
    position: relative;
    min-width: 0;
    min-height: 0;
    overflow: hidden;
    border-top: 1px solid var(--border-frost-subtle);
    border-bottom: 1px solid var(--border-frost-subtle);
  }
  @media (prefers-reduced-motion: reduce) {
    .studio.docked {
      transition: none !important;
    }
  }
</style>
