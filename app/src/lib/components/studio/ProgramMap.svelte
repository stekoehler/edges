<script lang="ts">
  import { getContext } from 'svelte'
  import RinkGlyphMarker from './RinkGlyphMarker.svelte'
  import SkaterLiveMarker from './SkaterLiveMarker.svelte'
  import { resolveGlyphSpec } from '../../studio/glyphRegistry'
  import {
    glyphGlow,
    glyphOutlineColorFromSelection,
    glyphOutlineEnabled,
    glyphOutlineSelection,
    glyphOverrides,
    glyphScale,
  } from '../../preferences/glyphPrefs'
  import { annotationPosition } from '../../studio/annotations'
  import {
    decodePlacementPayload,
    inferEventFromPlacement,
    markerGlyphForEvent,
    markerGlyphFromInferred,
    PLACEMENT_MIME,
    showEventOnRink,
    type PlacementPayload,
  } from '../../studio/placement'
  import { fromSvg, pathCurveLengthSvg, pathToSvgD, toSvg } from '../../rink/coords'
  import {
    beginSpatialEdit,
    commitPlacementGhost,
    draftFreehandStroke,
    draftPathDrawPoint,
    finishRinkElementDrag,
    freehandDrawMode,
    moveEventOnRink,
    movePlacementGhost,
    openElementMenu,
    pathDrawSession,
    placementGhost,
    placeElementAt,
    rinkMenu,
    updatePathDrawHandle,
  } from '../../store'
  import {
    collectSnapAnchorsWithOwners,
    danglingOutgoingLeg,
    hitTestPathControl,
    segmentsToSvgD,
    snapToAnchorsWithOwners,
  } from '../../studio/pathDraw'
  import { pathDrawAnchorPos, resolvePathDrawRoles } from '../../studio/pathDrawAnchor'
  import { tryAutoRefitMovementTail } from '../../studio/pathSaveEffects'
  import { filterEventsByChapter, resolveEventChapterIndex } from '../../studio/chapters'
  import { ringColorForProgress } from '../../studio/colors'
  import { chapterMarkerRingMetrics, glyphLayoutMetrics } from '../../studio/glyphs'
  import { uiScaleMultiplier } from '../../studio/uiScale'
  import { canvasZoom } from '../../studio/canvasView'
  import { rinkMarkerZoomMultiplier, RINK_MARKER_ZOOM_COUPLING_DEFAULT } from '../../studio/rinkMarkerZoom'
  import { extrapolatedPlayheadSec } from '../../studio/smoothPlayhead'
  import {
    eventEndSec,
    pathMapRevealProgress,
    playbackRevealOpacity,
    skaterPlaybackContextAtSec,
  } from '../../studio/skaterTrajectory'
  import { skaterDisplayInitial, SKATER_PIN_DEFAULT_SIZE_PX } from '../../studio/skaterMarker'
  import { athleteProfile, programDesignSpeedMps, placementAnchorPos, studioConfig } from '../../store'
  import type { Point, ProgramChapter, ProgramDocument, ProgramEvent } from '../../types'
  import type { PathRevealProgress } from '../../studio/skaterTrajectory'
  import { pathDirectionMarkersForEvent } from '../../studio/pathDirectionMarkers'
  import type { CanvasNav } from '../../studio/canvasNav'

  const canvasNav = getContext<CanvasNav>('canvasNav')

  interface Props {
    doc: ProgramDocument
    scale?: number
    selected?: string | null
    drawMode?: boolean
    chapterFilter?: ProgramChapter | null
    playheadSec?: number
    isPlaying?: boolean
    onSelect?: (id: string) => void
  }

  let {
    doc,
    scale = 14,
    selected = null,
    drawMode = false,
    chapterFilter = null,
    playheadSec = 0,
    isPlaying = false,
    onSelect,
  }: Props = $props()

  const visibleEvents = $derived(filterEventsByChapter(doc.events, chapterFilter))

  const rinkMarkers = $derived(
    visibleEvents.filter((ev) => showEventOnRink(ev, doc.events)),
  )

  /** Elements actually on screen right now — path drawing must not snap to anything else
   *  (a chapter filter can hide elements; a hidden anchor with no marker reads as a bug). */
  const visibleEventIds = $derived(new Set(rinkMarkers.map((ev) => ev.id)))

  const elementOrderById = $derived.by(() => {
    const ordered = rinkMarkers
      .filter((ev) => ev.kind === 'element')
      .slice()
      .sort((a, b) => a.time.startSec - b.time.startSec)
    return new Map(ordered.map((ev, index) => [ev.id, index + 1]))
  })

  const chapterRingColorByEventId = $derived.by(() => {
    const chapters = doc.chapters ?? []
    if (!showChapterMarkerColors || chapters.length < 2) return new Map<string, string>()
    const map = new Map<string, string>()
    for (const ev of rinkMarkers) {
      if (ev.kind !== 'element') continue
      const index = resolveEventChapterIndex(ev, chapters)
      if (index == null) continue
      map.set(ev.id, ringColorForProgress(index, chapters.length))
    }
    return map
  })

  function markerLabel(ev: ProgramEvent, glyph: ReturnType<typeof markerGlyphForEvent>): string {
    if (glyph === 'pose') return ev.label ?? 'pose'
    if (glyph === 'choreo') return ev.element?.code ?? ev.label ?? 'choreo'
    if (glyph === 'expressive') {
      return ev.element?.code ?? ev.label ?? ev.beat?.intent?.split('.').pop() ?? 'beat'
    }
    return ev.element?.code ?? ev.label ?? ev.kind
  }

  const width = $derived(60 * scale)
  const height = $derived(30 * scale)

  let ghost = $state<{
    payload?: PlacementPayload
    existingEventId?: string
    pos: { x: number; y: number }
  } | null>(null)
  let anchorPos = $state<{ x: number; y: number } | null>(null)
  let dragOver = $state(false)
  let ghostDragging = $state(false)
  let svgEl = $state<SVGSVGElement | undefined>(undefined)
  let drawSession = $state<import('../../store').PathDrawSession | null>(null)
  let freehandMode = $state(false)
  let freehandActive = $state(false)
  let freehandPoints = $state<Point[]>([])
  let snapPreview = $state<{ x: number; y: number } | null>(null)
  let handleDrag = $state<{ segIdx: number; which: 'p0' | 'p1' | 'p2' | 'p3' } | null>(null)
  let elementDrag = $state<string | null>(null)
  /** Pointer captured on selected marker; move starts on first pointermove. */
  let elementDragPending = $state(false)
  let suppressClick = $state(false)
  let speedMps = $state(5.5)
  let smoothSec = $state(0)
  let showPathDirectionMarkers = $state(false)
  let showSkaterLivePin = $state(true)
  let showElementNumbering = $state(false)
  let showChapterMarkerColors = $state(true)
  let uiScaleFactor = $state(1)
  let canvasZoomLevel = $state(1)
  let rinkMarkerZoomCoupling = $state(RINK_MARKER_ZOOM_COUPLING_DEFAULT)
  const playheadClock = { anchorSec: 0, anchorPerf: 0 }

  canvasZoom.subscribe((z) => {
    canvasZoomLevel = z
  })

  programDesignSpeedMps.subscribe((v) => {
    speedMps = v
  })
  studioConfig.subscribe((v) => {
    showPathDirectionMarkers = v.showPathDirectionMarkers
    showSkaterLivePin = v.showSkaterLivePin
    showElementNumbering = v.showElementNumbering
    showChapterMarkerColors = v.showChapterMarkerColors
    rinkMarkerZoomCoupling = v.rinkMarkerZoomCoupling
    uiScaleFactor = uiScaleMultiplier(v.uiScale ?? 'default')
  })

  const markerUiScale = $derived(
    uiScaleFactor * rinkMarkerZoomMultiplier(canvasZoomLevel, rinkMarkerZoomCoupling),
  )

  $effect(() => {
    playheadClock.anchorSec = playheadSec
    playheadClock.anchorPerf = performance.now()
    if (!isPlaying) smoothSec = playheadSec
  })

  $effect(() => {
    if (!isPlaying) return
    const duration = doc.music.durationSec ?? 1e9
    let id = 0
    const tick = () => {
      smoothSec = extrapolatedPlayheadSec(
        playheadClock.anchorSec,
        playheadClock.anchorPerf,
        performance.now(),
        duration,
      )
      id = requestAnimationFrame(tick)
    }
    id = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(id)
  })

  const skaterTimeSec = $derived(isPlaying ? smoothSec : playheadSec)

  const skaterPinVisible = $derived(isPlaying || showSkaterLivePin)

  const skaterContext = $derived(
    skaterPinVisible ? skaterPlaybackContextAtSec(doc.events, skaterTimeSec, speedMps) : null,
  )

  const skaterInitial = $derived(
    skaterDisplayInitial($athleteProfile?.label ?? doc.meta?.skater),
  )

  function markerRevealOpacity(event: ProgramEvent): number {
    return playbackRevealOpacity(eventEndSec(event), playheadSec, isPlaying)
  }

  function pathRevealAtSec(event: ProgramEvent): PathRevealProgress {
    const t = isPlaying ? smoothSec : playheadSec
    return pathMapRevealProgress(event, doc.events, t, isPlaying, speedMps)
  }

  function annotationRevealOpacity(atSec: number | undefined): number {
    return playbackRevealOpacity(atSec ?? 0, playheadSec, isPlaying)
  }

  const MARKER_HIT_PX_SQ = 400
  /** Minimum spacing between captured freehand samples — keeps a long stroke's raw point count sane. */
  const FREEHAND_MIN_STEP_M = 0.15

  placementGhost.subscribe((v) => {
    ghost = v
    if (!v) ghostDragging = false
  })
  placementAnchorPos.subscribe((v) => {
    anchorPos = v
  })
  pathDrawSession.subscribe((v) => {
    drawSession = v
  })
  freehandDrawMode.subscribe((v) => {
    freehandMode = v
  })

  const elementOrder = $derived.by(() => {
    const els = visibleEvents
      .filter((e) => e.kind === 'element' && e.element)
      .sort((a, b) => a.time.startSec - b.time.startSec)
    const map = new Map<string, number>()
    els.forEach((e, i) => map.set(e.id, i))
    return { map, total: els.length }
  })

  function clientToRink(e: { clientX: number; clientY: number }, svg: SVGSVGElement) {
    const pt = svg.createSVGPoint()
    pt.x = e.clientX
    pt.y = e.clientY
    const loc = pt.matrixTransform(svg.getScreenCTM()?.inverse())
    return fromSvg(loc.x, loc.y, width, height)
  }

  function hitTestEventMarker(
    e: { clientX: number; clientY: number },
    svg: SVGSVGElement,
  ): string | null {
    const pt = svg.createSVGPoint()
    pt.x = e.clientX
    pt.y = e.clientY
    const loc = pt.matrixTransform(svg.getScreenCTM()?.inverse())

    let best: { id: string; d: number } | null = null
    for (const ev of rinkMarkers) {
      const pos = ev.exit?.pos ?? ev.entry?.pos
      if (!pos) continue
      const { sx, sy } = toSvg(pos.x, pos.y, width, height)
      const d = (sx - loc.x) ** 2 + (sy - loc.y) ** 2
      if (!best || d < best.d) best = { id: ev.id, d }
    }
    if (best && best.d < MARKER_HIT_PX_SQ) return best.id
    return null
  }

  function handlePointerDown(e: PointerEvent) {
    const svg = e.currentTarget as SVGSVGElement

    if (e.button === 1 && canvasNav) {
      canvasNav.beginPan(e)
      return
    }

    if (ghost) {
      ghostDragging = true
      svg.setPointerCapture(e.pointerId)
      movePlacementGhost(clientToRink(e, svg))
      e.preventDefault()
      return
    }

    if (drawMode && drawSession) {
      const rink = clientToRink(e, svg)
      const hit = hitTestPathControl(drawSession.draftSegments, rink)
      if (hit) {
        handleDrag = hit
        svg.setPointerCapture(e.pointerId)
        e.preventDefault()
        return
      }
      if (freehandMode) {
        freehandActive = true
        freehandPoints = [rink]
        svg.setPointerCapture(e.pointerId)
        e.preventDefault()
        return
      }
      draftPathDrawPoint(rink, visibleEventIds)
      e.preventDefault()
      return
    }

    if (!drawMode && !drawSession) {
      const hitId = hitTestEventMarker(e, svg)
      if (canvasNav?.spacePan() && e.button === 0) {
        canvasNav.beginPan(e)
        e.preventDefault()
        return
      }
      if (!hitId && e.button === 0 && !ghost && !drawSession) {
        canvasNav?.beginPan(e)
        return
      }
      if (hitId) {
        if (hitId !== selected) {
          onSelect?.(hitId)
          e.preventDefault()
          return
        }
        elementDrag = hitId
        elementDragPending = true
        suppressClick = false
        svg.setPointerCapture(e.pointerId)
        e.preventDefault()
        return
      }
    }
  }

  function handlePointerMove(e: PointerEvent) {
    if (elementDrag && svgEl) {
      if (elementDragPending) {
        beginSpatialEdit()
        elementDragPending = false
      }
      moveEventOnRink(elementDrag, clientToRink(e, svgEl), { recordHistory: false })
      suppressClick = true
      return
    }

    if (drawMode && drawSession && svgEl) {
      const rink = clientToRink(e, svgEl)
      if (freehandActive) {
        const last = freehandPoints[freehandPoints.length - 1]
        if (!last || Math.hypot(rink.x - last.x, rink.y - last.y) >= FREEHAND_MIN_STEP_M) {
          freehandPoints = [...freehandPoints, rink]
        }
      } else if (handleDrag) {
        updatePathDrawHandle(handleDrag.segIdx, handleDrag.which, rink, visibleEventIds)
        snapPreview = null
      } else {
        const anchors = collectSnapAnchorsWithOwners(doc.events, drawSession.eventId, visibleEventIds)
        const { point, snapped } = snapToAnchorsWithOwners(rink, anchors)
        snapPreview = snapped ? point : null
      }
    } else {
      snapPreview = null
    }

    if (!ghostDragging || !ghost || !svgEl) return
    movePlacementGhost(clientToRink(e, svgEl))
  }

  function handlePointerUp(e: PointerEvent) {
    if (elementDrag) {
      const draggedId = elementDrag
      if (!elementDragPending) {
        finishRinkElementDrag()
        tryAutoRefitMovementTail(draggedId)
      }
      elementDrag = null
      elementDragPending = false
      const svg = e.currentTarget as SVGSVGElement
      try {
        svg.releasePointerCapture(e.pointerId)
      } catch {
        /* ignore */
      }
      return
    }

    if (handleDrag) {
      handleDrag = null
      const svg = e.currentTarget as SVGSVGElement
      try {
        svg.releasePointerCapture(e.pointerId)
      } catch {
        /* ignore */
      }
      return
    }

    if (freehandActive) {
      const points = freehandPoints
      freehandActive = false
      freehandPoints = []
      const svg = e.currentTarget as SVGSVGElement
      try {
        svg.releasePointerCapture(e.pointerId)
      } catch {
        /* ignore */
      }
      if (points.length >= 2) draftFreehandStroke(points, visibleEventIds)
      return
    }

    if (!ghostDragging) return
    ghostDragging = false
    const svg = e.currentTarget as SVGSVGElement
    try {
      svg.releasePointerCapture(e.pointerId)
    } catch {
      /* ignore */
    }
    commitPlacementGhost()
  }

  function handleClick(e: MouseEvent) {
    if (ghostDragging || drawSession || suppressClick) {
      suppressClick = false
      return
    }
    if (ghost) {
      const svg = e.currentTarget as SVGSVGElement
      movePlacementGhost(clientToRink(e, svg))
      commitPlacementGhost()
      return
    }
    const svg = e.currentTarget as SVGSVGElement

    const hitId = hitTestEventMarker(e, svg)
    if (hitId) {
      onSelect?.(hitId)
      return
    }
  }

  function handleContextMenu(e: MouseEvent) {
    if (drawSession) return
    e.preventDefault()
    const svg = e.currentTarget as SVGSVGElement
    const rink = clientToRink(e, svg)
    const targetEventId = hitTestEventMarker(e, svg)
    if (targetEventId) onSelect?.(targetEventId)
    openElementMenu({
      clientX: e.clientX,
      clientY: e.clientY,
      rinkPos: rink,
      targetEventId,
    })
  }

  function onDragOver(e: DragEvent) {
    const types = e.dataTransfer?.types ?? []
    if (!types.includes(PLACEMENT_MIME)) return
    e.preventDefault()
    dragOver = true
    if (e.dataTransfer) e.dataTransfer.dropEffect = 'copy'
  }

  function onDragLeave() {
    dragOver = false
  }

  function onDrop(e: DragEvent) {
    e.preventDefault()
    dragOver = false
    const raw = e.dataTransfer?.getData(PLACEMENT_MIME)
    if (!raw) return
    const payload = decodePlacementPayload(raw)
    if (!payload) return
    const svg = e.currentTarget as SVGSVGElement
    placeElementAt(payload, clientToRink(e, svg))
  }

  const paths = $derived(
    visibleEvents
      .filter(
        (e) =>
          (e.path?.length || e.pathCurve?.segments?.length) &&
          e.id !== drawSession?.eventId,
      )
      .sort((a, b) => a.time.startSec - b.time.startSec),
  )

  const draftPathD = $derived(
    drawSession ? segmentsToSvgD(drawSession.draftSegments, width, height) : null,
  )

  /** Raw stroke while dragging in freehand mode — cheap live preview, no fitting until release. */
  const freehandPreviewD = $derived(
    freehandActive && freehandPoints.length > 1
      ? freehandPoints
          .map((p, i) => {
            const { sx, sy } = toSvg(p.x, p.y, width, height)
            return `${i === 0 ? 'M' : 'L'} ${sx} ${sy}`
          })
          .join(' ')
      : null,
  )

  function progIndex(eventId: string) {
    return elementOrder.map.get(eventId) ?? 0
  }

  const ghostInferred = $derived.by(() => {
    if (!ghost) return null
    if (ghost.payload) {
      return inferEventFromPlacement(ghost.payload.code, ghost.payload.mode, {
        theatrical: ghost.payload.theatrical,
        expressionId: ghost.payload.expressionId,
        focus: ghost.payload.theatrical?.focus,
      })
    }
    if (ghost.existingEventId) {
      const eventId = ghost.existingEventId
      const ev = doc.events.find((e) => e.id === eventId)
      if (!ev) return null
      if (ev.element) {
        return {
          kind: ev.kind,
          label: ev.label,
          element: ev.element,
        } as ReturnType<typeof inferEventFromPlacement>
      }
    }
    return null
  })

  const ghostLabel = $derived(
    ghost?.payload?.code ??
      doc.events.find((e) => e.id === ghost?.existingEventId)?.label ??
      doc.events.find((e) => e.id === ghost?.existingEventId)?.element?.code ??
      '',
  )

  const ghostGlyph = $derived.by(() => {
    if (!ghost) return null
    if (ghost.payload) {
      return markerGlyphFromInferred(
        inferEventFromPlacement(ghost.payload.code, ghost.payload.mode, {
          theatrical: ghost.payload.theatrical,
          expressionId: ghost.payload.expressionId,
          focus: ghost.payload.theatrical?.focus,
        }),
      )
    }
    const ev = doc.events.find((e) => e.id === ghost!.existingEventId)
    return ev ? markerGlyphForEvent(ev) : null
  })
</script>

<!-- svelte-ignore a11y_click_events_have_key_events -->
<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
<svg
  bind:this={svgEl}
  class="map"
  class:ghost-active={!!ghost}
  class:ghost-dragging={ghostDragging}
  class:element-dragging={!!elementDrag}
  class:draw-active={drawMode && !!drawSession}
  class:drop-target={dragOver}
  class:playback-reveal={isPlaying}
  width={width}
  height={height}
  viewBox="0 0 {width} {height}"
  role="img"
  aria-label="Program map"
  onclick={handleClick}
  onpointerdown={handlePointerDown}
  onpointermove={handlePointerMove}
  onpointerup={handlePointerUp}
  onpointercancel={handlePointerUp}
  oncontextmenu={handleContextMenu}
  ondragover={onDragOver}
  ondragleave={onDragLeave}
  ondrop={onDrop}
>
  {#each paths as ev (ev.id)}
    {@const d = pathToSvgD(ev, width, height)}
    {@const reveal = pathRevealAtSec(ev)}
    {@const pathLen =
      ev.pathCurve?.segments?.length ? pathCurveLengthSvg(ev.pathCurve.segments, width, height) : 0}
    {@const dangling = danglingOutgoingLeg(ev, doc.events)}
    {@const stroke = dangling
      ? 'var(--warn)'
      : selected === ev.id
        ? 'var(--accent)'
        : 'var(--accent-teal)'}
    {@const strokeW = selected === ev.id ? 2.4 : 1.6}
    {#if d}
      {#if isPlaying && reveal.revealedFraction < 1}
        <path
          {d}
          fill="none"
          stroke={stroke}
          stroke-width={strokeW}
          stroke-linecap="round"
          class="path-dim"
          opacity={0.3}
        />
        <path
          {d}
          fill="none"
          stroke={stroke}
          stroke-width={strokeW}
          stroke-linecap="round"
          class="path-revealed"
          opacity={0.88}
          style="stroke-dasharray:{pathLen};stroke-dashoffset:{pathLen * (1 - reveal.revealedFraction)}"
        />
      {:else}
        <path
          {d}
          fill="none"
          stroke={stroke}
          stroke-width={strokeW}
          stroke-linecap="round"
          stroke-dasharray={dangling ? '5 5' : undefined}
          class:path-dangling={!!dangling}
          opacity={0.88}
        />
      {/if}
      {#if dangling}
        {@const tail = dangling[dangling.length - 1].p3}
        {@const { sx, sy } = toSvg(tail.x, tail.y, width, height)}
        <g class="dangling-tail" pointer-events="none">
          <circle cx={sx} cy={sy} r="10" class="dangling-ring" />
          <circle cx={sx} cy={sy} r="4" class="dangling-dot" />
        </g>
      {/if}
      {#if showPathDirectionMarkers}
        {#each pathDirectionMarkersForEvent(ev) as marker (marker.x + ',' + marker.y)}
          {@const p = toSvg(marker.x, marker.y, width, height)}
          {@const tip = toSvg(
            marker.x + Math.cos(marker.angleRad) * 0.35,
            marker.y + Math.sin(marker.angleRad) * 0.35,
            width,
            height,
          )}
          {@const angleDeg = (Math.atan2(tip.sy - p.sy, tip.sx - p.sx) * 180) / Math.PI + 180}
          <path
            d="M -4.5 0 L 4 -3.2 L 4 3.2 Z"
            class="path-direction-marker"
            fill="var(--accent-teal)"
            opacity="0.82"
            pointer-events="none"
            transform="translate({p.sx} {p.sy}) rotate({angleDeg})"
          />
        {/each}
      {/if}
    {/if}
  {/each}

  {#if freehandPreviewD}
    <path
      d={freehandPreviewD}
      fill="none"
      stroke="var(--accent-teal)"
      stroke-width="1.6"
      stroke-linecap="round"
      stroke-linejoin="round"
      stroke-dasharray="2 3"
      opacity="0.65"
      pointer-events="none"
      class="freehand-preview"
    />
  {/if}

  {#if draftPathD}
    <path
      d={draftPathD}
      fill="none"
      stroke="var(--accent-teal)"
      stroke-width="2.6"
      stroke-linecap="round"
      stroke-dasharray="6 4"
      opacity="0.92"
      class="draft-path"
    />
    {#if drawSession && !freehandActive}
      {#each drawSession.draftSegments as seg, i (i)}
        {@const p0 = toSvg(seg.p0.x, seg.p0.y, width, height)}
        {@const p3 = toSvg(seg.p3.x, seg.p3.y, width, height)}
        {@const p1 = toSvg(seg.p1.x, seg.p1.y, width, height)}
        {@const p2 = toSvg(seg.p2.x, seg.p2.y, width, height)}
        <line x1={p0.sx} y1={p0.sy} x2={p1.sx} y2={p1.sy} class="handle-arm" />
        <line x1={p2.sx} y1={p2.sy} x2={p3.sx} y2={p3.sy} class="handle-arm" />
        <circle
          cx={p1.sx}
          cy={p1.sy}
          r="5"
          class="path-handle"
          class:active={handleDrag != null && handleDrag.segIdx === i && handleDrag.which === 'p1'}
        />
        <circle
          cx={p2.sx}
          cy={p2.sy}
          r="5"
          class="path-handle"
          class:active={handleDrag != null && handleDrag.segIdx === i && handleDrag.which === 'p2'}
        />
        <circle
          cx={p3.sx}
          cy={p3.sy}
          r="6"
          class="path-endpoint"
          class:active={handleDrag != null && handleDrag.segIdx === i && handleDrag.which === 'p3'}
        />
        {#if i === 0}
          <circle
            cx={p0.sx}
            cy={p0.sy}
            r="6"
            class="path-endpoint path-start"
            class:active={handleDrag != null && handleDrag.segIdx === 0 && handleDrag.which === 'p0'}
          />
        {/if}
      {/each}
    {/if}
  {/if}

  {#if snapPreview}
    {@const { sx, sy } = toSvg(snapPreview.x, snapPreview.y, width, height)}
    <circle cx={sx} cy={sy} r="7" class="snap-ring" />
  {/if}

  {#if drawSession}
    {@const session = drawSession}
    {@const pathRoles = resolvePathDrawRoles(
      doc.events,
      session.armedEventId ?? session.startEventId,
      session.lastSnapEventId,
    )}
    {@const targetEv = doc.events.find((e) => e.id === pathRoles.targetId)}
    {@const anchorEv = pathRoles.anchorId
      ? doc.events.find((e) => e.id === pathRoles.anchorId)
      : undefined}
    {@const targetPos = pathDrawAnchorPos(targetEv)}
    {@const anchorPos = pathDrawAnchorPos(anchorEv)}
    {@const unsnapped =
      session.lastSnapEventId === (session.armedEventId ?? session.startEventId)}
    {#if targetPos}
      {@const { sx, sy } = toSvg(targetPos.x, targetPos.y, width, height)}
      {#if anchorPos && unsnapped && !session.draftSegments.length}
        {@const { sx: px, sy: py } = toSvg(anchorPos.x, anchorPos.y, width, height)}
        <line x1={sx} y1={sy} x2={px} y2={py} class="path-predecessor-hint" pointer-events="none" />
      {/if}
      <g class="path-anchor path-anchor-start" pointer-events="none">
        <circle cx={sx} cy={sy} r="16" class="anchor-ring" />
        <circle cx={sx} cy={sy} r="6" class="anchor-dot" />
        <text
          x={sx}
          y={sy - 20}
          text-anchor="middle"
          class="anchor-label"
          font-size={9 * markerUiScale}
          font-weight="600"
          font-family="Nunito Sans, system-ui, sans-serif"
        >Target</text>
      </g>
    {/if}
    {#if anchorPos && !unsnapped}
      {@const { sx, sy } = toSvg(anchorPos.x, anchorPos.y, width, height)}
      <g class="path-anchor path-anchor-active" pointer-events="none">
        <circle cx={sx} cy={sy} r="16" class="anchor-ring active" />
        <circle cx={sx} cy={sy} r="6" class="anchor-dot active" />
        <text
          x={sx}
          y={sy - 20}
          text-anchor="middle"
          class="anchor-label active"
          font-size={9 * markerUiScale}
          font-weight="600"
          font-family="Nunito Sans, system-ui, sans-serif"
        >Anchor</text>
      </g>
      {#if session.draftSegments.length}
        {@const last = session.draftSegments[session.draftSegments.length - 1].p3}
        {@const { sx: lx, sy: ly } = toSvg(last.x, last.y, width, height)}
        <line x1={sx} y1={sy} x2={lx} y2={ly} class="anchor-leader" />
      {/if}
    {/if}
  {/if}

  {#each rinkMarkers as ev (ev.id)}
    {@const pos = ev.exit?.pos ?? ev.entry?.pos}
    {@const pathRoles = drawSession
      ? resolvePathDrawRoles(
          doc.events,
          drawSession.armedEventId ?? drawSession.startEventId,
          drawSession.lastSnapEventId,
        )
      : null}
    {@const isPathAnchor =
      drawSession &&
      pathRoles &&
      (ev.id === pathRoles.targetId || ev.id === pathRoles.anchorId)}
    {#if pos}
      {@const { sx, sy } = toSvg(pos.x, pos.y, width, height)}
      {@const glyph = markerGlyphForEvent(ev)}
      {@const spec = resolveGlyphSpec(glyph, $glyphOverrides)}
      {@const labelMetrics = glyphLayoutMetrics(false, $glyphScale, markerUiScale)}
      {@const chapterRingColor = chapterRingColorByEventId.get(ev.id) ?? null}
      {@const chapterRing = chapterRingColor ? chapterMarkerRingMetrics($glyphScale, false, markerUiScale) : null}
      <g class="rink-marker" opacity={markerRevealOpacity(ev)}>
        <RinkGlyphMarker
          {spec}
          x={sx}
          y={sy}
          scale={$glyphScale}
          uiScale={markerUiScale}
          glow={$glyphGlow}
          outline={glyphOutlineEnabled($glyphOutlineSelection)}
          outlineColor={glyphOutlineColorFromSelection($glyphOutlineSelection)}
          {chapterRingColor}
          selected={selected === ev.id}
          interactive
          pathAnchor={Boolean(isPathAnchor)}
        />
        {#if showElementNumbering && ev.kind === 'element'}
          {@const order = elementOrderById.get(ev.id)}
          {#if order}
            {@const badgeX = sx - 9 * $glyphScale * markerUiScale}
            {@const badgeY = sy - 8 * $glyphScale * markerUiScale}
            {@const badgeR = (order >= 10 ? 6.5 : 5.5) * $glyphScale * markerUiScale}
            <g class="element-order-badge" pointer-events="none">
              <circle cx={badgeX} cy={badgeY} r={badgeR} class="element-order-ring" />
              <text
                x={badgeX}
                y={badgeY}
                text-anchor="middle"
                dominant-baseline="central"
                class="element-order"
                font-size={(order >= 10 ? 6.5 : 7) * $glyphScale * markerUiScale}
                font-weight="700"
                font-family="Nunito Sans, system-ui, sans-serif"
              >{order}</text>
            </g>
          {/if}
        {/if}
        <text
          x={sx + (chapterRing ? chapterRing.outerRadius + 3 * $glyphScale * markerUiScale : labelMetrics.labelOffsetX)}
          y={sy + labelMetrics.labelOffsetY}
          font-size={labelMetrics.labelFont}
          font-weight="600"
          fill="var(--blade)"
          font-family="Nunito Sans, system-ui, sans-serif"
        >{markerLabel(ev, glyph)}</text>
      </g>
    {/if}
  {/each}

  {#if skaterContext}
    {@const { sx, sy } = toSvg(skaterContext.x, skaterContext.y, width, height)}
    <SkaterLiveMarker
      x={sx}
      y={sy}
      initial={skaterInitial}
      accent={skaterContext.accent}
      phase={skaterContext.phase}
      segmentDurationSec={skaterContext.segmentDurationSec}
      size={SKATER_PIN_DEFAULT_SIZE_PX * markerUiScale}
    />
  {/if}

  {#if anchorPos && !ghost}
    {@const { sx, sy } = toSvg(anchorPos.x, anchorPos.y, width, height)}
    <g class="placement-anchor" pointer-events="none">
      <circle cx={sx} cy={sy} r="11" class="anchor-ring" />
      <circle cx={sx} cy={sy} r="3" class="anchor-dot" />
      <text
        x={sx + 12}
        y={sy + 4}
        font-size={9 * markerUiScale}
        font-weight="600"
        fill="var(--path)"
        font-family="Nunito Sans, system-ui, sans-serif"
      >Place here</text>
    </g>
  {/if}

  {#if ghost && ghostInferred}
    {@const { sx, sy } = toSvg(ghost.pos.x, ghost.pos.y, width, height)}
    {@const ghostSpec = resolveGlyphSpec(ghostGlyph ?? 'element', $glyphOverrides)}
    {@const ghostLabelMetrics = glyphLayoutMetrics(true, $glyphScale, markerUiScale)}
    <g class="placement-ghost" pointer-events="none">
      <circle cx={sx} cy={sy} r={16 * $glyphScale} class="ghost-ring" />
      <RinkGlyphMarker
        spec={ghostSpec}
        x={sx}
        y={sy}
        variant="ghost"
        scale={$glyphScale}
        uiScale={markerUiScale}
        outline={glyphOutlineEnabled($glyphOutlineSelection)}
        outlineColor={glyphOutlineColorFromSelection($glyphOutlineSelection)}
      />
      <text
        x={sx + ghostLabelMetrics.labelOffsetX + 3 * $glyphScale * markerUiScale}
        y={sy + ghostLabelMetrics.labelOffsetY}
        font-size={ghostLabelMetrics.labelFont + 1}
        font-weight="600"
        fill="var(--ink)"
        font-family="Nunito Sans, system-ui, sans-serif"
      >{ghostLabel}</text>
    </g>
  {/if}

  {#each doc.annotations ?? [] as ann (ann.id)}
    {@const pos = annotationPosition(ann, doc.events)}
    {#if pos}
      {@const { sx, sy } = toSvg(pos.x, pos.y, width, height)}
      {@const annSpec = resolveGlyphSpec('annotation', $glyphOverrides)}
      <g class="annotation-pin" opacity={annotationRevealOpacity(ann.anchor?.atSec)}>
        <RinkGlyphMarker
          spec={annSpec}
          x={sx}
          y={sy}
          scale={$glyphScale}
          uiScale={markerUiScale}
          glow={$glyphGlow}
          outline={glyphOutlineEnabled($glyphOutlineSelection)}
          outlineColor={glyphOutlineColorFromSelection($glyphOutlineSelection)}
        />
      </g>
    {/if}
  {/each}
</svg>

<style>
  .map {
    position: absolute;
    left: 0;
    top: 0;
    cursor: grab;
    z-index: 2;
    touch-action: none;
    /* Bezier handles (p1/p2) are unclamped and can sit past the rink edge — the SVG's
     * default overflow:hidden would clip them there even though they're on-screen. */
    overflow: visible;
  }
  .map.ghost-active {
    cursor: grab;
  }
  .map.ghost-dragging {
    cursor: grabbing;
  }
  .map.element-dragging {
    cursor: grabbing;
  }
  .map :global(.drag-target) {
    cursor: grab;
  }
  .map :global(.marker-glow) {
    filter: drop-shadow(0 0 4px rgba(var(--ink-rgb), 0.35));
  }
  .map :global(.marker-selected-glow) {
    filter: drop-shadow(0 0 7px rgba(var(--accent-rgb), 0.55));
  }
  .map :global(.path-anchor-marker) {
    filter: drop-shadow(0 0 6px var(--glow-teal));
  }
  .map :global(.selection-ring) {
    transform-box: fill-box;
    transform-origin: center;
    animation: selection-ring-in 0.18s ease-out;
  }
  @keyframes selection-ring-in {
    from {
      opacity: 0;
      transform: scale(0.82);
    }
    to {
      opacity: 1;
      transform: scale(1);
    }
  }
  .map :global(.element-order-ring) {
    fill: var(--ink);
  }
  .map :global(.element-order) {
    fill: var(--ice);
    pointer-events: none;
  }
  .map:not(.draw-active):not(.ghost-active):not(.ghost-dragging):not(.element-dragging) {
    cursor: grab;
  }
  .map.draw-active {
    cursor: crosshair;
  }
  .snap-ring {
    fill: var(--surface-accent-soft);
    stroke: var(--accent);
    stroke-width: 1.5;
    pointer-events: none;
  }
  .draft-path {
    pointer-events: none;
  }
  .handle-arm {
    stroke: var(--stroke-accent-muted);
    stroke-width: 1;
    pointer-events: none;
  }
  .path-handle {
    fill: var(--surface-marker);
    stroke: var(--accent);
    stroke-width: 1.5;
    cursor: grab;
  }
  .path-handle.active {
    fill: var(--accent);
    stroke: var(--ink);
    cursor: grabbing;
  }
  .path-endpoint {
    fill: var(--fill-teal-soft);
    stroke: var(--accent-forest);
    stroke-width: 1.8;
    cursor: grab;
  }
  .path-endpoint.path-start {
    fill: var(--surface-forest-soft);
  }
  .path-endpoint.active {
    fill: var(--accent-teal);
    stroke: var(--accent-forest);
    cursor: grabbing;
  }
  .anchor-ring {
    fill: var(--surface-forest-faint);
    stroke: var(--accent-forest);
    stroke-width: 1.5;
    stroke-dasharray: 5 4;
    animation: anchor-pulse 1.4s ease-in-out infinite;
  }
  .anchor-ring.active {
    fill: var(--surface-teal-chip);
    stroke: var(--accent-teal);
  }
  .anchor-dot {
    fill: var(--accent-forest);
    stroke: var(--surface-marker);
    stroke-width: 1.2;
  }
  .anchor-dot.active {
    fill: var(--accent-teal);
  }
  .anchor-label {
    fill: var(--accent-forest);
    letter-spacing: 0.6px;
    text-transform: uppercase;
  }
  .anchor-label.active {
    fill: var(--accent-teal);
  }
  .anchor-leader {
    stroke: var(--accent-teal);
    stroke-width: 1.4;
    stroke-dasharray: 4 5;
    opacity: 0.75;
    pointer-events: none;
  }
  .path-predecessor-hint {
    stroke: var(--accent-forest);
    stroke-width: 1.2;
    stroke-dasharray: 3 6;
    opacity: 0.45;
    pointer-events: none;
  }
  .path-dangling {
    animation: anchor-pulse 1.4s ease-in-out infinite;
  }
  .dangling-ring {
    fill: none;
    stroke: var(--warn);
    stroke-width: 1.5;
    stroke-dasharray: 3 3;
    animation: anchor-pulse 1.4s ease-in-out infinite;
  }
  .dangling-dot {
    fill: var(--warn);
    opacity: 0.85;
  }
  @keyframes anchor-pulse {
    0%,
    100% {
      opacity: 0.55;
    }
    50% {
      opacity: 1;
    }
  }
  .map.drop-target {
    outline: 2px dashed var(--border-accent);
    outline-offset: -2px;
  }
  .ghost-ring {
    fill: var(--surface-accent-muted);
    stroke: var(--accent);
    stroke-width: 1.5;
    stroke-dasharray: 4 3;
    animation: pulse 1.2s ease-in-out infinite;
  }
  @keyframes pulse {
    0%,
    100% {
      opacity: 0.55;
    }
    50% {
      opacity: 1;
    }
  }
  .map.playback-reveal path,
  .map.playback-reveal .rink-marker,
  .map.playback-reveal .annotation-pin {
    transition: opacity 0.22s ease;
  }
  @media (prefers-reduced-motion: reduce) {
    .anchor-ring {
      animation: none;
    }
    .ghost-ring {
      animation: none;
      opacity: 0.85;
    }
    .map.playback-reveal path,
    .map.playback-reveal .rink-marker,
    .map.playback-reveal .annotation-pin {
      transition: none;
    }
  }
  .path-revealed {
    pointer-events: none;
  }
</style>
