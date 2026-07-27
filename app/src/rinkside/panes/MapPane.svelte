<script lang="ts">
  import RinkGlyphMarker from '../../lib/components/studio/RinkGlyphMarker.svelte'
  import { getSortedEvents } from '../../lib/document/read'
  import {
    glyphGlow,
    glyphOutlineColorFromSelection,
    glyphOutlineEnabled,
    glyphOutlineSelection,
    glyphOverrides,
    glyphScale,
  } from '../../lib/preferences/glyphPrefs'
  import { pathToSvgD, toSvg } from '../../lib/rink/coords'
  import {
    rinkSheetLayout,
    rinkVerticalLine,
    RINK_SHEET_COLORS,
  } from '../../lib/rink/rinkSheetInViewBox'
  import { BLUE_LINE_OFFSET_M } from '../../lib/rink/sheet-geometry'
  import { resolveGlyphSpec } from '../../lib/studio/glyphRegistry'
  import { glyphLayoutMetrics } from '../../lib/studio/glyphs'
  import {
    eventMarkerPos,
    markerGlyphForEvent,
    showEventOnRink,
  } from '../../lib/studio/placement'
  import { loadStudioConfig } from '../../lib/studio/studioConfig'
  import { uiScaleMultiplier } from '../../lib/studio/uiScale'
  import type { ProgramEvent } from '../../lib/types'
  import type { PaneSlotLayout } from '../layout/paneSlotLayout'
  import type { RinksideProjectionSnapshot } from '../projection'
  import RinksidePaneFrame from '../RinksidePaneFrame.svelte'

  interface Props {
    snapshot: RinksideProjectionSnapshot
    layout: PaneSlotLayout
  }

  let { snapshot, layout }: Props = $props()

  const SVG_W = 360
  const SVG_H = 180
  const markerUiScale = uiScaleMultiplier(loadStudioConfig().uiScale ?? 'default')

  const sheet = $derived(rinkSheetLayout(SVG_W, SVG_H))
  const board = $derived({
    x: sheet.ox + sheet.line / 2,
    y: sheet.oy + sheet.line / 2,
    width: sheet.w - sheet.line,
    height: sheet.h - sheet.line,
    rx: Math.max(0, sheet.corner - sheet.line / 2),
  })

  const rinkEvents = $derived(
    snapshot.doc
      ? getSortedEvents(snapshot.doc).filter((event) => showEventOnRink(event, snapshot.doc!.events))
      : [],
  )

  const summary = $derived(
    snapshot.mapPaths.length
      ? `Program map with ${snapshot.mapPaths.length} paths and ${rinkEvents.length} markers`
      : 'Empty program map',
  )

  function markerLabel(event: ProgramEvent): string {
    const glyph = markerGlyphForEvent(event)
    if (glyph === 'pose') return event.label ?? 'pose'
    if (glyph === 'expressive') {
      return event.element?.code ?? event.label ?? event.beat?.intent?.split('.').pop() ?? 'beat'
    }
    return event.element?.code ?? event.label ?? event.kind
  }

  function pathForEvent(event: ProgramEvent): string | null {
    return pathToSvgD(event, SVG_W, SVG_H)
  }

  const centerLine = $derived(rinkVerticalLine(0, SVG_W, SVG_H))
  const quarterLines = $derived([-BLUE_LINE_OFFSET_M, BLUE_LINE_OFFSET_M] as const)
</script>

<RinksidePaneFrame title="Map" paneId="map" {layout}>
  {#if !snapshot.doc}
    <p class="empty">Load a program to see the rink map.</p>
  {:else if !snapshot.mapPaths.length && !rinkEvents.length}
    <p class="empty">No paths or markers on this program.</p>
  {:else}
    <div class="map-void">
      <svg
        class="rink-svg"
        viewBox="0 0 {SVG_W} {SVG_H}"
        role="img"
        aria-label={summary}
        preserveAspectRatio="xMidYMid meet"
      >
        <rect
          x={sheet.ox}
          y={sheet.oy}
          width={sheet.w}
          height={sheet.h}
          rx={sheet.corner}
          fill={RINK_SHEET_COLORS.ice}
        />
        <rect
          x={board.x}
          y={board.y}
          width={board.width}
          height={board.height}
          rx={board.rx}
          fill="none"
          stroke={RINK_SHEET_COLORS.boards}
          stroke-width={sheet.line}
        />
        {#each quarterLines as xm (xm)}
          {@const line = rinkVerticalLine(xm, SVG_W, SVG_H)}
          <line
            x1={line.x1}
            y1={line.y1}
            x2={line.x2}
            y2={line.y2}
            stroke={RINK_SHEET_COLORS.quarter}
            stroke-width={sheet.line}
          />
        {/each}
        <line
          x1={centerLine.x1}
          y1={centerLine.y1}
          x2={centerLine.x2}
          y2={centerLine.y2}
          stroke={RINK_SHEET_COLORS.center}
          stroke-width={sheet.line}
        />

        {#each snapshot.mapPaths as path (path.id)}
          {@const event = snapshot.doc?.events.find((e) => e.id === path.id)}
          {#if event}
            {@const d = pathForEvent(event)}
            {@const active = snapshot.activeEvent?.id === path.id}
            {#if d}
              <path
                {d}
                fill="none"
                stroke={active ? 'var(--ink)' : 'var(--accent-teal)'}
                stroke-width={active ? 2.6 : 1.8}
                stroke-linecap="round"
                stroke-linejoin="round"
                opacity={active ? 0.95 : 0.72}
              />
            {/if}
          {/if}
        {/each}

        {#each rinkEvents as event (event.id)}
          {@const pos = eventMarkerPos(event)}
          {#if pos}
            {@const { sx, sy } = toSvg(pos.x, pos.y, SVG_W, SVG_H)}
            {@const glyph = markerGlyphForEvent(event)}
            {@const spec = resolveGlyphSpec(glyph, $glyphOverrides)}
            {@const labelMetrics = glyphLayoutMetrics(false, $glyphScale, markerUiScale)}
            {@const active = snapshot.activeEvent?.id === event.id}
            <g class="rink-marker" opacity={active ? 1 : 0.88}>
              <RinkGlyphMarker
                {spec}
                x={sx}
                y={sy}
                scale={$glyphScale}
                uiScale={markerUiScale}
                glow={$glyphGlow}
                outline={glyphOutlineEnabled($glyphOutlineSelection)}
                outlineColor={glyphOutlineColorFromSelection($glyphOutlineSelection)}
                selected={active}
              />
              <text
                x={sx + labelMetrics.labelOffsetX}
                y={sy + labelMetrics.labelOffsetY}
                font-size={labelMetrics.labelFont}
                font-weight="600"
                fill="var(--blade)"
                font-family="Nunito Sans, system-ui, sans-serif"
              >
                {markerLabel(event)}
              </text>
            </g>
          {/if}
        {/each}
      </svg>
    </div>
  {/if}
</RinksidePaneFrame>

<style>
  .empty {
    margin: var(--space-3);
    color: var(--edge);
    font-size: var(--type-sm);
  }
  .map-void {
    height: 100%;
    min-height: 100px;
    display: flex;
    align-items: stretch;
    justify-content: center;
    padding: var(--space-1);
    background: transparent;
  }
  .rink-svg {
    width: 100%;
    height: 100%;
    display: block;
    filter: var(--rink-surface-filter, none);
  }
</style>
