<script lang="ts">
  import RinkGlyphMarker from '../../lib/components/studio/RinkGlyphMarker.svelte'
  import {
    eventInChapter,
    getChapterRinkBounds,
    getRinkBoundsForEvents,
    getSequenceWindowEvents,
    getSortedEvents,
    rinkBoundsToViewBox,
  } from '../../lib/document/read'
  import { pathToSvgD, toSvg } from '../../lib/rink/coords'
  import {
    rinkMarkingClipRectFromSheet,
    rinkSheetLayout,
    rinkVerticalLine,
    RINK_SHEET_COLORS,
  } from '../../lib/rink/rinkSheetInViewBox'
  import { resolveRinkMarkings } from '../../lib/rink/rinkMarkings'
  import { studioConfig } from '../../lib/store'
  import {
    eventMarkerPos,
    showEventOnRink,
  } from '../../lib/studio/placement'
  import type { ProgramEvent } from '../../lib/types'
  import type { PaneSlotLayout } from '../layout/paneSlotLayout'
  import type { RinksideProjectionSnapshot } from '../projection'
  import {
    RINKSIDE_GLYPH_SCALE,
    RINKSIDE_GLYPH_UI_SCALE,
    rinksideGlyphSpecForEvent,
  } from '../rinksideGlyphs'
  import RinksidePaneFrame from '../RinksidePaneFrame.svelte'

  interface Props {
    snapshot: RinksideProjectionSnapshot
    layout: PaneSlotLayout
  }

  let { snapshot, layout }: Props = $props()

  const SVG_W = 360
  const SVG_H = 180

  let mapZoom = $state<'scoped' | 'full'>('scoped')
  let rinkLinePreset = $state<'isu_quarter' | 'iihf' | 'nhl_scaled'>('isu_quarter')
  let showHockeyMarkers = $state(false)

  studioConfig.subscribe((v) => {
    rinkLinePreset = v.rinkLinePreset
    showHockeyMarkers = v.showHockeyMarkers
  })

  const rinkMarkings = $derived(resolveRinkMarkings(rinkLinePreset, showHockeyMarkers))

  const sheet = $derived(rinkSheetLayout(SVG_W, SVG_H))
  const hockeyClipRect = $derived(rinkMarkingClipRectFromSheet(sheet))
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

  const scopedEventIds = $derived.by(() => {
    const scope = snapshot.sessionScope
    if (scope.kind === 'chapter' && scope.chapter && snapshot.doc) {
      return new Set(
        getSortedEvents(snapshot.doc)
          .filter((event) => eventInChapter(event, scope.chapter!))
          .map((event) => event.id),
      )
    }
    if (scope.kind === 'window') {
      return new Set(scope.windowEventIds)
    }
    return new Set(rinkEvents.map((event) => event.id))
  })

  const scopedBounds = $derived.by(() => {
    if (!snapshot.doc || mapZoom === 'full') return null
    const scope = snapshot.sessionScope
    if (scope.kind === 'chapter' && scope.chapter) {
      return getChapterRinkBounds(snapshot.doc, scope.chapter)
    }
    if (scope.kind === 'window' && scope.focusEventId) {
      const events = getSequenceWindowEvents(snapshot.doc, scope.focusEventId)
      return getRinkBoundsForEvents(events)
    }
    return null
  })

  const viewBox = $derived(
    scopedBounds ? rinkBoundsToViewBox(scopedBounds, SVG_W, SVG_H) : `0 0 ${SVG_W} ${SVG_H}`,
  )

  const summary = $derived(
    snapshot.mapPaths.length
      ? `Program map with ${snapshot.mapPaths.length} paths and ${rinkEvents.length} markers`
      : 'Empty program map',
  )

  function pathForEvent(event: ProgramEvent): string | null {
    return pathToSvgD(event, SVG_W, SVG_H)
  }

  function markerIndex(event: ProgramEvent): number | null {
    return snapshot.sequenceOrderIndex.get(event.id) ?? null
  }

  function badgeLayout(sx: number, sy: number, active: boolean) {
    const radius = active ? 9 : 7
    const bx = sx + 10
    const by = sy - 12
    return { bx, by, radius, fontSize: active ? 10 : 9 }
  }

  function circleAt(cx: number, cy: number, radiusM: number) {
    const center = toSvg(cx, cy, SVG_W, SVG_H)
    const edge = toSvg(cx + radiusM, cy, SVG_W, SVG_H)
    return {
      cx: center.sx,
      cy: center.sy,
      r: Math.abs(edge.sx - center.sx),
    }
  }

  function inScope(eventId: string): boolean {
    return scopedEventIds.has(eventId)
  }

  const centerLine = $derived(rinkVerticalLine(0, SVG_W, SVG_H, 'marking'))
  const quarterLines = $derived(
    [-rinkMarkings.blueLineOffsetM, rinkMarkings.blueLineOffsetM] as const,
  )
</script>

<RinksidePaneFrame title="Map" paneId="map" {layout} scroll="none">
  {#if !snapshot.doc}
    <p class="empty">Load a program to see the rink map.</p>
  {:else if !snapshot.mapPaths.length && !rinkEvents.length}
    <p class="empty">No paths or markers on this program.</p>
  {:else}
    <div class="map-void">
      <div class="map-toolbar">
        <button
          type="button"
          class="zoom-btn"
          class:active={mapZoom === 'scoped'}
          aria-pressed={mapZoom === 'scoped'}
          onclick={() => (mapZoom = 'scoped')}
        >
          Passage
        </button>
        <button
          type="button"
          class="zoom-btn"
          class:active={mapZoom === 'full'}
          aria-pressed={mapZoom === 'full'}
          onclick={() => (mapZoom = 'full')}
        >
          Full rink
        </button>
      </div>
      <svg
        class="rink-svg"
        viewBox={viewBox}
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
          {@const line = rinkVerticalLine(xm, SVG_W, SVG_H, 'marking')}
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

        {#if rinkMarkings.showHockeyOverlay && rinkMarkings.goalLineOffsetM != null}
          <defs>
            <clipPath id="rink-hockey-clip-map">
              <rect
                x={hockeyClipRect.x}
                y={hockeyClipRect.y}
                width={hockeyClipRect.width}
                height={hockeyClipRect.height}
                rx={hockeyClipRect.rx}
              />
            </clipPath>
          </defs>
          <g clip-path="url(#rink-hockey-clip-map)">
            {#each [-rinkMarkings.goalLineOffsetM, rinkMarkings.goalLineOffsetM] as xm (xm)}
              {@const goalLine = rinkVerticalLine(xm, SVG_W, SVG_H, 'marking')}
              <line
                x1={goalLine.x1}
                y1={goalLine.y1}
                x2={goalLine.x2}
                y2={goalLine.y2}
                stroke={RINK_SHEET_COLORS.goal}
                stroke-width={sheet.line}
                opacity="0.85"
              />
            {/each}
            {#if rinkMarkings.centerCircleRadiusM != null}
              {@const centerCircle = circleAt(0, 0, rinkMarkings.centerCircleRadiusM)}
              {@const centerDot = circleAt(0, 0, rinkMarkings.faceOffDotRadiusM)}
              <circle
                cx={centerCircle.cx}
                cy={centerCircle.cy}
                r={centerCircle.r}
                fill="none"
                stroke={RINK_SHEET_COLORS.faceoff}
                stroke-width={sheet.line}
                opacity="0.5"
              />
              <circle cx={centerDot.cx} cy={centerDot.cy} r={centerDot.r} fill={RINK_SHEET_COLORS.faceoff} />
            {/if}
            {#if rinkMarkings.endZoneCircleRadiusM != null}
              {#each rinkMarkings.endZoneCircleCenters as center (center.x + ',' + center.y)}
                {@const endCircle = circleAt(center.x, center.y, rinkMarkings.endZoneCircleRadiusM)}
                {@const endDot = circleAt(center.x, center.y, rinkMarkings.faceOffDotRadiusM)}
                <circle
                  cx={endCircle.cx}
                  cy={endCircle.cy}
                  r={endCircle.r}
                  fill="none"
                  stroke={RINK_SHEET_COLORS.goal}
                  stroke-width={sheet.line}
                  opacity="0.5"
                />
                <circle cx={endDot.cx} cy={endDot.cy} r={endDot.r} fill={RINK_SHEET_COLORS.goal} />
              {/each}
            {/if}
          </g>
        {/if}

        {#each snapshot.mapPaths as path (path.id)}
          {@const event = snapshot.doc?.events.find((e) => e.id === path.id)}
          {#if event}
            {@const d = pathForEvent(event)}
            {@const active = snapshot.activeEvent?.id === path.id}
            {@const scoped = inScope(path.id)}
            {#if d}
              <path
                {d}
                fill="none"
                stroke={active ? 'var(--ink)' : 'var(--accent-teal)'}
                stroke-width={active ? 2.6 : scoped ? 1.8 : 1.2}
                stroke-linecap="round"
                stroke-linejoin="round"
                opacity={active ? 0.95 : scoped ? 0.72 : 0.22}
              />
            {/if}
          {/if}
        {/each}

        {#each rinkEvents as event (event.id)}
          {@const pos = eventMarkerPos(event)}
          {#if pos}
            {@const { sx, sy } = toSvg(pos.x, pos.y, SVG_W, SVG_H)}
            {@const spec = rinksideGlyphSpecForEvent(event)}
            {@const active = snapshot.activeEvent?.id === event.id}
            {@const scoped = inScope(event.id)}
            {@const index = markerIndex(event)}
            {#if index != null}
              {@const badge = badgeLayout(sx, sy, active)}
              <g class="rink-marker" class:active class:ghost={!scoped} opacity={active ? 1 : scoped ? 0.88 : 0.28}>
                <RinkGlyphMarker
                  {spec}
                  x={sx}
                  y={sy}
                  scale={RINKSIDE_GLYPH_SCALE}
                  uiScale={RINKSIDE_GLYPH_UI_SCALE}
                  glow={false}
                  outline={active}
                  selected={active}
                  variant={scoped ? 'marker' : 'ghost'}
                />
                {#if active}
                  <circle
                    class="marker-badge-ring"
                    cx={badge.bx}
                    cy={badge.by}
                    r={badge.radius + 2}
                    fill="none"
                    stroke="var(--accent)"
                    stroke-width="1.5"
                  />
                {/if}
                <circle
                  class="marker-badge"
                  class:active
                  cx={badge.bx}
                  cy={badge.by}
                  r={badge.radius}
                  fill={active ? 'var(--accent)' : 'var(--ice-deep, var(--ice))'}
                  stroke={active ? 'var(--accent)' : 'var(--blade)'}
                  stroke-width="1.2"
                  opacity={scoped ? 1 : 0.55}
                />
                <text
                  class="marker-badge-label"
                  x={badge.bx}
                  y={badge.by}
                  text-anchor="middle"
                  dominant-baseline="central"
                  font-size={badge.fontSize}
                  font-weight="700"
                  fill={active ? 'var(--ice)' : 'var(--ink)'}
                  font-family="var(--font-data, Nunito Sans, system-ui, sans-serif)"
                  opacity={scoped ? 1 : 0.55}
                >
                  {index}
                </text>
              </g>
            {/if}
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
    flex-direction: column;
    padding: var(--space-1);
    background: transparent;
  }
  .map-toolbar {
    display: flex;
    gap: var(--space-1);
    justify-content: flex-end;
    padding: 0 var(--space-1) var(--space-1);
  }
  .zoom-btn {
    min-height: 2rem;
    padding: 0 var(--space-2);
    border-radius: 999px;
    border: 1px solid color-mix(in oklab, var(--ink) 14%, transparent);
    background: color-mix(in oklab, var(--ice-deep, var(--ice)) 90%, transparent);
    color: var(--edge);
    font: inherit;
    font-size: var(--type-caption);
    font-weight: 600;
    cursor: pointer;
    touch-action: manipulation;
  }
  .zoom-btn.active {
    color: var(--accent);
    border-color: color-mix(in oklab, var(--accent) 40%, transparent);
    background: color-mix(in oklab, var(--accent) 10%, transparent);
  }
  .rink-svg {
    flex: 1;
    width: 100%;
    min-height: 0;
    display: block;
    filter: var(--rink-surface-filter, none);
  }
  .marker-badge-label {
    pointer-events: none;
    font-variant-numeric: tabular-nums;
  }
</style>
