<script lang="ts">
  import { formatTimelineSec, TRACK_LANES } from '../../studio/colors'
  import { CHAPTER_MIN_DURATION_SEC } from '../../studio/chapters'
  import { annotationAtSec, buildAnnotationMarkers } from '../../studio/annotations'
  import { pathConnectorClips } from '../../studio/pathTimeline'
  import { pathClipTimeStressed } from '../../studio/pathTimeConflict'
  import { eventDurationSec } from '../../studio/durationDefaults'
  import {
    isCompileableChoreoEvent,
  } from '../../engine/choreoSequence'
  import { isCompileableTurnEvent } from '../../engine/stepSequence'
  import {
    activeChapter,
    activeChapterId,
    openNoteCreateDialog,
    openChapterCreateDialog,
    beginSpatialEdit,
    clearChapterFilter,
    clearMovementSelection,
    compileChoreoSequence,
    compileStepSequence,
    programDesignSpeedMps,
    movementSelect,
    openAnnotationMenu,
    openChapterMenu,
    openElementMenu,
    reportTimelinePlacementFeedback,
    selectedAnnotationId,
    shiftExtendMovementSelection,
    toggleActiveChapter,
    updateAnnotation,
    updateChapter,
  } from '../../store'
  import MusicWaveformLane from './MusicWaveformLane.svelte'
  import TimelineSecGrid from './TimelineSecGrid.svelte'
  import TimelineZoomControls from './TimelineZoomControls.svelte'
  import { loaded, setStudioConfig, studioConfig } from '../../store'
  import {
    clampViewStart,
    clientXToSec,
    contentOffsetPx,
    contentWidthPx,
    panTimeline,
    rulerTickPlan,
    ticksInRange,
    ticksOnStep,
    TIMELINE_ZOOM_MIN,
    timelineViewStart,
    timelineZoom,
    visibleDuration,
    zoomTimelineAtPlayhead,
  } from '../../studio/timelineView'
  import {
    clipLabelKind,
    movementEventClipLabel,
    theatricalClipLabel,
    visibleClipLabel,
  } from '../../studio/timelineClipLabels'
  import { uiScaleMultiplier } from '../../studio/uiScale'
  import type { ProgramChapter, ProgramDocument } from '../../types'

  /** Timeline lanes that support shift-click multi-select (tooltip on draggable clips). */
  const MULTI_SELECT_TRACKS = new Set<string>(['elements', 'steps', 'expression', 'notes'])

  interface Props {
    doc: ProgramDocument
    playheadSec?: number
    nextInsertSec?: number | null
    selected?: string | null
    onSelect?: (id: string) => void
    onSeek?: (sec: number) => void
    onMoveEvent?: (id: string, startSec: number) => void
    onResizeEvent?: (id: string, edge: 'start' | 'end', pointerSec: number) => void
  }

  let {
    doc,
    playheadSec = 0,
    nextInsertSec = null,
    selected = null,
    onSelect,
    onSeek,
    onMoveEvent,
    onResizeEvent,
  }: Props = $props()

  const duration = $derived(doc.music.durationSec)

  let interaction = $state<
    | { kind: 'scrub'; laneEl: HTMLElement }
    | {
        kind: 'grab'
        id: string
        laneEl: HTMLElement
        /** Pointer time minus clip start — keeps grab point under cursor when zoomed. */
        grabOffsetSec: number
        dur: number
        annotation?: boolean
      }
    | null
  >(null)

  let chapterDrag = $state<{
    id: string
    edge: 'start' | 'end'
    laneEl: HTMLElement
    origStart: number
    origEnd: number
  } | null>(null)

  let chapterMoveDrag = $state<{
    id: string
    laneEl: HTMLElement
    /** Pointer time minus chapter start — keeps grab point under cursor. */
    grabOffsetSec: number
    dur: number
    startClientX: number
    startClientY: number
    /** Past the click-vs-drag threshold — a browser click still fires after pointerup even
     * on a real drag, so this also tells onChapterClick to skip the active-toggle. */
    moved: boolean
  } | null>(null)

  /** Set from chapterMoveDrag.moved right before it's cleared on pointerup, so the click
   * event that follows (fires after pointerup) knows whether to suppress the toggle. */
  let suppressNextChapterClick = false

  let eventEdgeDrag = $state<{
    id: string
    edge: 'start' | 'end'
    laneEl: HTMLElement
    origStart: number
    origDur: number
  } | null>(null)

  let scrubSec = $state<number | null>(null)
  let grabbingId = $state<string | null>(null)

  let filterChapter = $state<ProgramChapter | null>(null)
  let activeChapterKey = $state<string | null>(null)
  let speedMps = $state(5.5)

  let selectedAnnotation = $state<string | null>(null)
  let audioBlob = $state<Blob | null>(null)
  let showBeatGrid = $state(false)
  let showTimelineChapters = $state(true)
  let showTimelineNotes = $state(true)
  let minimizeMusicLane = $state(false)
  let zoom = $state(1)
  let viewStart = $state(0)
  let tracksEl: HTMLDivElement | undefined = $state()
  let viewportWidth = $state(400)
  let uiScaleFactor = $state(1)

  loaded.subscribe((pkg) => {
    audioBlob = pkg?.audioBlob ?? null
  })
  studioConfig.subscribe((cfg) => {
    showBeatGrid = cfg.showBeatGrid
    showTimelineChapters = cfg.showTimelineChapters
    showTimelineNotes = cfg.showTimelineNotes
    minimizeMusicLane = cfg.minimizeMusicLane
    uiScaleFactor = uiScaleMultiplier(cfg.uiScale ?? 'default')
  })
  timelineZoom.subscribe((z) => {
    zoom = z
  })
  timelineViewStart.subscribe((v) => {
    viewStart = v
  })

  const visibleSec = $derived(visibleDuration(duration, zoom))
  const viewEnd = $derived(Math.min(duration, viewStart + visibleSec))
  const contentW = $derived(contentWidthPx(viewportWidth, zoom))
  const contentOff = $derived(contentOffsetPx(viewStart, duration, viewportWidth, zoom))
  const rulerPlan = $derived(rulerTickPlan(visibleSec, viewportWidth))

  const majorTicks = $derived(ticksInRange(viewStart, viewEnd, rulerPlan.majorSec))
  const subMajorTicks = $derived(
    rulerPlan.subMajorSec > 0 && !rulerPlan.labelSeconds
      ? ticksOnStep(viewStart, viewEnd, rulerPlan.subMajorSec, [rulerPlan.majorSec])
      : [],
  )
  const secondTicks = $derived(
    rulerPlan.secondSec > 0
      ? ticksOnStep(viewStart, viewEnd, rulerPlan.secondSec, [
          rulerPlan.majorSec,
          rulerPlan.subMajorSec,
        ])
      : [],
  )
  const secondLabeledTicks = $derived(
    rulerPlan.labelSeconds &&
      rulerPlan.secondSec > 0 &&
      rulerPlan.majorSec !== rulerPlan.secondSec
      ? ticksOnStep(viewStart, viewEnd, rulerPlan.secondSec, [
          rulerPlan.majorSec,
          rulerPlan.subMajorSec,
        ])
      : [],
  )
  const halfSecondTicks = $derived(
    rulerPlan.halfSec > 0
      ? ticksOnStep(viewStart, viewEnd, rulerPlan.halfSec, [
          rulerPlan.majorSec,
          rulerPlan.subMajorSec,
          rulerPlan.secondSec,
        ])
      : [],
  )
  const fineTicks = $derived(
    rulerPlan.fineSec > 0
      ? ticksOnStep(viewStart, viewEnd, rulerPlan.fineSec, [
          rulerPlan.majorSec,
          rulerPlan.subMajorSec,
          rulerPlan.secondSec,
          rulerPlan.halfSec,
        ])
      : [],
  )

  $effect(() => {
    if (!tracksEl) return
    const ro = new ResizeObserver((entries) => {
      const w = entries[0]?.contentRect.width ?? 0
      if (w > 0) viewportWidth = Math.max(80, w - 92)
    })
    ro.observe(tracksEl)
    viewportWidth = Math.max(80, tracksEl.clientWidth - 92)
    return () => ro.disconnect()
  })

  $effect(() => {
    const clamped = clampViewStart(viewStart, duration, zoom)
    if (Math.abs(clamped - viewStart) > 1e-6) timelineViewStart.set(clamped)
  })

  function toggleBeatGrid() {
    setStudioConfig({ showBeatGrid: !showBeatGrid })
  }

  const hasBeatMap = $derived((doc.music.beatMap?.length ?? 0) > 0)

  activeChapter.subscribe((v) => {
    filterChapter = v
  })
  activeChapterId.subscribe((v) => {
    activeChapterKey = v
  })
  programDesignSpeedMps.subscribe((v) => {
    speedMps = v
  })
  selectedAnnotationId.subscribe((v) => {
    selectedAnnotation = v
  })

  $effect(() => {
    const id = selectedAnnotation
    if (!id || !tracksEl) return
    queueMicrotask(() => {
      const el = tracksEl?.querySelector(`[data-annotation-id="${id}"]`)
      el?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
    })
  })

  const compileableChoreoSelection = $derived(
    movementSelect.ids.filter((id) => {
      const ev = doc.events.find((e) => e.id === id)
      return ev && isCompileableChoreoEvent(ev)
    }),
  )

  const canCompileChoreoSelection = $derived(compileableChoreoSelection.length >= 2)

  function onCompileChoreoSelection() {
    if (!canCompileChoreoSelection) return
    compileChoreoSequence(compileableChoreoSelection)
  }

  const compileableSelection = $derived(
    movementSelect.ids.filter((id) => {
      const ev = doc.events.find((e) => e.id === id)
      return ev && isCompileableTurnEvent(ev)
    }),
  )

  const canCompileSelection = $derived(compileableSelection.length >= 2)

  function onCompileSelection() {
    if (!canCompileSelection) return
    compileStepSequence(compileableSelection)
  }

  const chapters = $derived(doc.chapters ?? [])

  type Clip = {
    id: string
    start: number
    dur: number
    label: string
    kind?: 'event' | 'path' | 'annotation'
    bodyPreview?: string
    isEmpty?: boolean
    ownerEventId?: string
    pathOwnerEventId?: string
    targetEventId?: string
    pathTimeStressed?: boolean
  }

  type Track = {
    id: keyof typeof TRACK_LANES
    label: string
    laneColor: string
    clipColor: string
    draggable: boolean
    menuable: boolean
    clips: Clip[]
  }

  const tracks = $derived.by((): Track[] => {
    const el = doc.events
      .filter((e) => e.kind === 'element' && e.element)
      .map((e) => ({
        id: e.id,
        start: e.time.startSec,
        dur: eventDurationSec(e),
        label: e.element!.code,
      }))

    const steps = doc.events
      .filter((e) => ['transition', 'step'].includes(e.kind))
      .map((e) => ({
        id: e.id,
        start: e.time.startSec,
        dur: eventDurationSec(e),
        label: movementEventClipLabel(e),
        kind: 'event' as const,
      }))

    const pathClips = pathConnectorClips(doc.events, speedMps).map((p) => ({
      id: p.id,
      start: p.start,
      dur: p.dur,
      label: p.label,
      kind: 'path' as const,
      ownerEventId: p.ownerEventId,
      pathOwnerEventId: p.pathOwnerEventId,
      targetEventId: p.targetEventId,
      pathTimeStressed: pathClipTimeStressed(doc.events, p),
    }))

    const movementClips = [...pathClips, ...steps].sort((a, b) => a.start - b.start || (a.kind === 'path' ? -1 : 1))

    const expr = buildAnnotationMarkers(doc.annotations ?? [], doc.events, doc.music.phrases).sort(
      (a, b) => a.start - b.start || a.id.localeCompare(b.id),
    )

    const theat = doc.events
      .filter((e) => e.kind === 'theatrical' || e.kind === 'choreo' || e.kind === 'pose')
      .map((e) => ({
        id: e.id,
        start: e.time.startSec,
        dur: eventDurationSec(e),
        label: theatricalClipLabel(e),
        kind: 'event' as const,
      }))

    const lane = (
      id: keyof typeof TRACK_LANES,
      clips: Clip[],
      draggable = false,
      menuable = false,
    ) => ({
      id,
      label: TRACK_LANES[id].label,
      laneColor: `var(--track-${id})`,
      clipColor: `var(--track-${id}-clip)`,
      draggable,
      menuable,
      clips,
    })

    return [
      lane('ruler', []),
      lane('music', []),
      lane('chapters', []),
      lane('notes', expr, true, true),
      lane('elements', el, true, true),
      lane('steps', movementClips, true, true),
      lane('expression', theat, true, true),
    ]
  })

  const visibleTracks = $derived(
    tracks.filter((track) => {
      if (track.id === 'chapters' && !showTimelineChapters) return false
      if (track.id === 'notes' && !showTimelineNotes) return false
      return true
    }),
  )

  function laneViewportEl(el: HTMLElement): HTMLElement {
    return el.classList.contains('lane-viewport')
      ? el
      : (el.closest('.lane-viewport') as HTMLElement)
  }

  function secAtPointer(clientX: number, laneViewport: HTMLElement): number {
    return clientXToSec(clientX, laneViewport, duration, viewStart, zoom)
  }

  function secPx(sec: number): number {
    if (duration <= 0) return 0
    return (sec / duration) * contentW
  }

  function clipWidthPx(clip: Clip): number {
    const w = secPx(clip.dur)
    if (clip.kind === 'path') return w
    return Math.max(w, 6)
  }

  function clipText(clip: Clip, trackId: keyof typeof TRACK_LANES): string {
    return visibleClipLabel(clip.label, clipWidthPx(clip), clipLabelKind(trackId, clip), uiScaleFactor)
  }

  function onTracksWheel(e: WheelEvent) {
    if (duration <= 0) return

    if (e.ctrlKey || e.metaKey) {
      e.preventDefault()
      zoomTimelineAtPlayhead(e.deltaY > 0 ? 1 / 1.12 : 1.12, playheadSec, duration)
      return
    }

    if (zoom > TIMELINE_ZOOM_MIN + 1e-6) {
      e.preventDefault()
      const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY
      panTimeline((delta / 200) * visibleSec, duration)
    }
  }

  function clipInChapter(clip: Clip, chapter: ProgramChapter | null): boolean {
    if (!chapter) return true
    const end = clip.start + clip.dur
    return clip.start < chapter.endSec && end > chapter.startSec
  }

  function seekAtClientX(clientX: number, laneEl: HTMLElement) {
    const sec = clientXToSec(clientX, laneEl, duration, viewStart, zoom)
    scrubSec = sec
    onSeek?.(sec)
  }

  function onLanePointerDown(e: PointerEvent, laneEl: HTMLElement) {
    if (e.button !== 0 || interaction || chapterDrag || chapterMoveDrag || eventEdgeDrag) return
    const target = e.target as HTMLElement
    if (target.closest('.clip, .chapter-block, .chapter-edge, .clip-edge, .scrub-label')) return
    e.preventDefault()
    interaction = { kind: 'scrub', laneEl }
    seekAtClientX(e.clientX, laneEl)
    laneEl.setPointerCapture(e.pointerId)
  }

  function onAddChapter(e: MouseEvent) {
    e.stopPropagation()
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect()
    openChapterCreateDialog({ clientX: rect.left, clientY: rect.bottom + 2 })
  }

  function onChapterClick(e: MouseEvent, chapter: ProgramChapter) {
    e.stopPropagation()
    if (suppressNextChapterClick) {
      suppressNextChapterClick = false
      return
    }
    toggleActiveChapter(chapter.id)
  }

  function onChapterContext(e: MouseEvent, chapter: ProgramChapter) {
    e.preventDefault()
    e.stopPropagation()
    openChapterMenu({ clientX: e.clientX, clientY: e.clientY, chapterId: chapter.id })
  }

  function startChapterEdgeDrag(
    e: PointerEvent,
    chapter: ProgramChapter,
    edge: 'start' | 'end',
    laneEl: HTMLElement,
  ) {
    e.stopPropagation()
    e.preventDefault()
    beginSpatialEdit()
    chapterDrag = {
      id: chapter.id,
      edge,
      laneEl,
      origStart: chapter.startSec,
      origEnd: chapter.endSec,
    }
    ;(e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId)
  }

  function startChapterMoveDrag(e: PointerEvent, chapter: ProgramChapter, laneEl: HTMLElement) {
    if (e.button !== 0) return
    e.stopPropagation()
    beginSpatialEdit()
    chapterMoveDrag = {
      id: chapter.id,
      laneEl,
      grabOffsetSec: secAtPointer(e.clientX, laneEl) - chapter.startSec,
      dur: chapter.endSec - chapter.startSec,
      startClientX: e.clientX,
      startClientY: e.clientY,
      moved: false,
    }
    ;(e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId)
  }

  function startClipEdgeDrag(
    e: PointerEvent,
    clip: Clip,
    edge: 'start' | 'end',
    laneEl: HTMLElement,
  ) {
    e.stopPropagation()
    e.preventDefault()
    beginSpatialEdit()
    onSelect?.(clip.id)
    grabbingId = clip.id
    eventEdgeDrag = {
      id: clip.id,
      edge,
      laneEl,
      origStart: clip.start,
      origDur: clip.dur,
    }
    ;(e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId)
  }

  function openMenuForPathClip(clip: Clip, clientX: number, clientY: number) {
    const pathOwnerId = clip.pathOwnerEventId ?? clip.ownerEventId
    if (!pathOwnerId) return
    const owner = doc.events.find((e) => e.id === pathOwnerId)
    const from = doc.events.find((e) => e.id === clip.ownerEventId)
    const to = doc.events.find((e) => e.id === clip.targetEventId)
    const legLabel =
      from && to
        ? `Path · ${from.element?.code ?? from.label ?? from.id} → ${to.element?.code ?? to.label ?? to.id}`
        : clip.label
    const rinkPos = owner?.exit?.pos ?? owner?.entry?.pos ?? { x: 0, y: 0 }
    onSelect?.(pathOwnerId)
    openElementMenu({
      clientX,
      clientY,
      rinkPos,
      targetEventId: pathOwnerId,
      pathLegLabel: legLabel,
    })
  }

  function onAddNote(e: MouseEvent) {
    e.stopPropagation()
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect()
    openNoteCreateDialog({ clientX: rect.left, clientY: rect.bottom + 2 })
  }

  function onNotesLaneDoubleClick(e: MouseEvent, laneEl: HTMLElement) {
    if (e.button !== 0) return
    e.stopPropagation()
    const sec = clientXToSec(e.clientX, laneEl, duration, viewStart, zoom)
    openNoteCreateDialog({
      clientX: e.clientX,
      clientY: e.clientY,
      startSec: sec,
    })
  }

  function openMenuForAnnotation(annotationId: string, clientX: number, clientY: number) {
    openAnnotationMenu({ clientX, clientY, annotationId })
  }

  function openMenuForClip(clipId: string, clientX: number, clientY: number, ownerEventId?: string) {
    const id = ownerEventId ?? clipId
    const ev = doc.events.find((e) => e.id === id)
    const rinkPos = ev?.exit?.pos ?? ev?.entry?.pos ?? { x: 0, y: 0 }
    onSelect?.(id)
    openElementMenu({ clientX, clientY, rinkPos, targetEventId: id })
  }

  function startAnnotationPointer(e: PointerEvent, clip: Clip, laneContent: HTMLElement) {
    if (e.button !== 0) return
    e.stopPropagation()
    e.preventDefault()
    beginSpatialEdit()
    const laneViewport = laneViewportEl(laneContent)
    grabbingId = clip.id
    selectedAnnotationId.set(clip.id)
    interaction = {
      kind: 'grab',
      id: clip.id,
      laneEl: laneViewport,
      grabOffsetSec: secAtPointer(e.clientX, laneViewport) - clip.start,
      dur: clip.dur,
      annotation: true,
    }
    ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
  }

  function onClipShiftClick(
    e: MouseEvent,
    clip: Clip,
    trackId: keyof typeof TRACK_LANES,
  ) {
    if (clip.kind === 'path' || clip.kind === 'annotation') return
    if (!MULTI_SELECT_TRACKS.has(trackId) || !e.shiftKey) return
    e.stopPropagation()
    e.preventDefault()
    shiftExtendMovementSelection(clip.id, selected ?? null)
    onSelect?.(clip.id)
  }

  function startClipPointer(
    e: PointerEvent,
    clip: Clip,
    laneContent: HTMLElement,
    trackId: keyof typeof TRACK_LANES,
  ) {
    if (e.button !== 0 || clip.kind === 'path' || clip.kind === 'annotation') return
    if (MULTI_SELECT_TRACKS.has(trackId) && e.shiftKey) {
      e.stopPropagation()
      return
    }
    if (MULTI_SELECT_TRACKS.has(trackId)) clearMovementSelection()
    e.stopPropagation()
    e.preventDefault()
    beginSpatialEdit()
    const laneViewport = laneViewportEl(laneContent)
    grabbingId = clip.id
    onSelect?.(clip.id)
    interaction = {
      kind: 'grab',
      id: clip.id,
      laneEl: laneViewport,
      grabOffsetSec: secAtPointer(e.clientX, laneViewport) - clip.start,
      dur: clip.dur,
    }
    ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
  }

  function onWindowPointerMove(e: PointerEvent) {
    if (chapterMoveDrag) {
      if (!chapterMoveDrag.moved) {
        const dx = e.clientX - chapterMoveDrag.startClientX
        const dy = e.clientY - chapterMoveDrag.startClientY
        if (Math.hypot(dx, dy) < 3) return
        chapterMoveDrag = { ...chapterMoveDrag, moved: true }
      }
      const t = secAtPointer(e.clientX, chapterMoveDrag.laneEl) - chapterMoveDrag.grabOffsetSec
      const maxStart = Math.max(0, duration - chapterMoveDrag.dur)
      const nextStart = Math.max(0, Math.min(maxStart, t))
      updateChapter(
        chapterMoveDrag.id,
        { startSec: nextStart, endSec: nextStart + chapterMoveDrag.dur },
        { recordHistory: false },
      )
      return
    }

    if (chapterDrag) {
      const t = secAtPointer(e.clientX, chapterDrag.laneEl)
      if (chapterDrag.edge === 'start') {
        const next = Math.max(
          0,
          Math.min(chapterDrag.origEnd - CHAPTER_MIN_DURATION_SEC, t),
        )
        updateChapter(chapterDrag.id, { startSec: next }, { recordHistory: false })
      } else {
        const next = Math.max(
          chapterDrag.origStart + CHAPTER_MIN_DURATION_SEC,
          Math.min(duration, t),
        )
        updateChapter(chapterDrag.id, { endSec: next }, { recordHistory: false })
      }
      return
    }

    if (eventEdgeDrag) {
      const t = secAtPointer(e.clientX, eventEdgeDrag.laneEl)
      onResizeEvent?.(eventEdgeDrag.id, eventEdgeDrag.edge, t)
      return
    }

    if (interaction?.kind === 'scrub') {
      seekAtClientX(e.clientX, interaction.laneEl)
      return
    }

    if (interaction?.kind === 'grab') {
      const next = secAtPointer(e.clientX, interaction.laneEl) - interaction.grabOffsetSec
      if (interaction.annotation) {
        const maxStart = Math.max(0, duration - interaction.dur)
        const clamped = Math.max(0, Math.min(maxStart, next))
        updateAnnotation(interaction.id, { atSec: clamped }, { recordHistory: false })
      } else {
        const maxStart = Math.max(0, duration - interaction.dur)
        const clamped = Math.max(0, Math.min(maxStart, next))
        onMoveEvent?.(interaction.id, clamped)
      }
    }
  }

  function onWindowPointerUp() {
    if (chapterMoveDrag) {
      suppressNextChapterClick = chapterMoveDrag.moved
      chapterMoveDrag = null
      return
    }
    if (chapterDrag) {
      chapterDrag = null
      return
    }
    if (eventEdgeDrag) {
      reportTimelinePlacementFeedback(eventEdgeDrag.id)
      grabbingId = null
      eventEdgeDrag = null
      return
    }
    if (interaction?.kind === 'grab') {
      if (!interaction.annotation) {
        reportTimelinePlacementFeedback(interaction.id)
      }
      grabbingId = null
    }
    if (interaction?.kind === 'scrub') {
      scrubSec = null
    }
    interaction = null
  }
</script>

<svelte:window onpointermove={onWindowPointerMove} onpointerup={onWindowPointerUp} />

<div
  class="tracks pane-fill"
  class:scrubbing={interaction?.kind === 'scrub'}
  class:grabbing={!!grabbingId}
  bind:this={tracksEl}
  onwheel={onTracksWheel}
>
  <div class="stack">
    {#each visibleTracks as track (track.id)}
      <div
        class="row"
        class:ruler-row={track.id === 'ruler'}
        class:music-row={track.id === 'music' && !minimizeMusicLane}
        class:music-row-compact={track.id === 'music' && minimizeMusicLane}
        style="--lane:{track.laneColor}"
      >
        {#if track.id === 'chapters'}
          <div class="row-label material-shell-chrome row-label-with-tools">
            <span class="row-label-text">{track.label}</span>
            <div class="row-label-actions">
              <button type="button" class="chip" title="Add chapter at playhead" onclick={onAddChapter}>+</button>
              {#if filterChapter}
                <button type="button" class="chip active" title="Show full program" onclick={clearChapterFilter}>
                  All
                </button>
              {/if}
            </div>
          </div>
        {:else if track.id === 'steps'}
          <div class="row-label material-shell-chrome row-label-with-tools">
            <span class="row-label-text">{track.label}</span>
            {#if canCompileSelection || canCompileChoreoSelection}
              <div class="row-label-actions">
                {#if canCompileSelection}
                  <button
                    type="button"
                    class="chip compile"
                    title="Compile selected turns into a step sequence"
                    onclick={onCompileSelection}
                  >
                    StSq ({compileableSelection.length})
                  </button>
                {/if}
                {#if canCompileChoreoSelection}
                  <button
                    type="button"
                    class="chip compile choreo"
                    title="Compile selected choreo moves into ChSq1"
                    onclick={onCompileChoreoSelection}
                  >
                    ChSq ({compileableChoreoSelection.length})
                  </button>
                {/if}
              </div>
            {/if}
          </div>
        {:else if track.id === 'notes'}
          <div class="row-label material-shell-chrome row-label-with-tools">
            <span class="row-label-text">{track.label}</span>
            <div class="row-label-actions">
              <button type="button" class="chip" title="Add note at playhead" onclick={onAddNote}>+</button>
            </div>
          </div>
        {:else if track.id === 'music'}
          <div class="row-label material-shell-chrome row-label-with-tools">
            <span class="row-label-text">{track.label}</span>
            {#if hasBeatMap}
              <div class="row-label-actions">
                <button
                  type="button"
                  class="chip"
                  class:active={showBeatGrid}
                  title="Overlay bar/beat grid on waveform"
                  onclick={toggleBeatGrid}
                >
                  Beats
                </button>
              </div>
            {/if}
          </div>
        {:else if track.id === 'ruler'}
          <div class="row-label material-shell-chrome ruler-label">
            <TimelineZoomControls {playheadSec} durationSec={duration} />
          </div>
        {:else}
          <div class="row-label material-shell-chrome">{track.label}</div>
        {/if}
        <!-- svelte-ignore a11y_no_static_element_interactions -->
        <div
          class="lane lane-viewport"
          class:axis-lane={track.id === 'ruler'}
          class:music-lane={track.id === 'music'}
          class:scrub-lane={track.id === 'ruler'}
          onpointerdown={(e) => onLanePointerDown(e, e.currentTarget)}
          ondblclick={(e) => track.id === 'notes' && onNotesLaneDoubleClick(e, e.currentTarget)}
        >
          <div
            class="lane-content"
            class:music-content={track.id === 'music'}
            style="width:{contentW}px; transform: translateX({-contentOff}px)"
          >
          {#if track.id === 'music'}
            <MusicWaveformLane
              audioBlob={audioBlob}
              audioRef={doc.music.audioRef}
              durationSec={duration}
              viewStartSec={viewStart}
              visibleSec={visibleSec}
              {viewportWidth}
              beatMap={doc.music.beatMap}
              {showBeatGrid}
            />
          {/if}
          {#if track.id !== 'ruler'}
            <TimelineSecGrid
              {majorTicks}
              {subMajorTicks}
              {secondTicks}
              {secondLabeledTicks}
              {halfSecondTicks}
              {fineTicks}
              secPx={secPx}
            />
          {/if}
          {#if track.id === 'ruler'}
            <div class="axis">
              <div class="baseline"></div>
              {#each fineTicks as t}
                <div class="ruler-mark ruler-tier-c" style="left:{secPx(t)}px"></div>
              {/each}
              {#each halfSecondTicks as t}
                <div class="ruler-mark ruler-tier-b" style="left:{secPx(t)}px"></div>
              {/each}
              {#each secondTicks as t}
                <div class="ruler-mark ruler-tier-c" style="left:{secPx(t)}px"></div>
              {/each}
              {#each subMajorTicks as t}
                <div class="sub-major-tick" style="left:{secPx(t)}px">
                  <div class="ruler-mark ruler-tier-b sub-major-mark"></div>
                  <span class="sub-major-label data">{formatTimelineSec(t)}</span>
                </div>
              {/each}
              {#each secondLabeledTicks as t}
                <div class="second-labeled-tick" style="left:{secPx(t)}px">
                  <div class="ruler-mark ruler-tier-c second-mark"></div>
                  <span class="second-label data">{formatTimelineSec(t)}</span>
                </div>
              {/each}
              {#each majorTicks as t}
                <div class="major-tick" style="left:{secPx(t)}px">
                  <div class="ruler-mark ruler-tier-a major-mark"></div>
                  <span class="major-label data">{formatTimelineSec(t)}</span>
                </div>
              {/each}
              {#if nextInsertSec != null}
                <div
                  class="insert-tick"
                  style="left:{secPx(nextInsertSec)}px"
                  title="Next placement at {formatTimelineSec(nextInsertSec)}"
                ></div>
              {/if}
            </div>
            {#if scrubSec != null}
              <div class="scrub-label data" style="left:{secPx(scrubSec)}px">
                {formatTimelineSec(scrubSec)}
              </div>
            {/if}
          {:else if track.id === 'chapters'}
            {#each chapters as chapter (chapter.id)}
              <!-- svelte-ignore a11y_no_static_element_interactions -->
              <div
                class="chapter-block"
                class:active={activeChapterKey === chapter.id}
                class:grabbing={chapterMoveDrag?.id === chapter.id && chapterMoveDrag.moved}
                style="left:{secPx(chapter.startSec)}px;width:{Math.max(secPx(chapter.endSec - chapter.startSec), 8)}px"
                title="{chapter.label} — click to focus · drag to move · drag edges to resize · right-click to edit"
                role="button"
                tabindex="0"
                onclick={(e) => onChapterClick(e, chapter)}
                oncontextmenu={(e) => onChapterContext(e, chapter)}
                onkeydown={(e) => e.key === 'Enter' && toggleActiveChapter(chapter.id)}
                onpointerdown={(e) =>
                  startChapterMoveDrag(e, chapter, laneViewportEl(e.currentTarget as HTMLElement))}
              >
                <!-- svelte-ignore a11y_no_static_element_interactions -->
                <div
                  class="chapter-edge start"
                  onpointerdown={(e) =>
                    startChapterEdgeDrag(e, chapter, 'start', laneViewportEl(e.currentTarget as HTMLElement))}
                ></div>
                <span class="chapter-name">{chapter.label}</span>
                <!-- svelte-ignore a11y_no_static_element_interactions -->
                <div
                  class="chapter-edge end"
                  onpointerdown={(e) =>
                    startChapterEdgeDrag(e, chapter, 'end', laneViewportEl(e.currentTarget as HTMLElement))}
                ></div>
              </div>
            {/each}
          {:else}
            {#each track.clips as clip (clip.id)}
              {#if clipInChapter(clip, filterChapter)}
              {@const clipLabel = clipText(clip, track.id)}
              {#if clip.kind === 'path'}
                <button
                  type="button"
                  class="clip path-clip"
                  class:time-stressed={clip.pathTimeStressed}
                  class:sel={selected === (clip.pathOwnerEventId ?? clip.ownerEventId)}
                  class:label-hidden={!clipLabel}
                  style="left:{secPx(clip.start)}px;width:{secPx(clip.dur)}px"
                  title="{clip.label} glide after prior element{clip.pathTimeStressed
                    ? ' · not enough time before path completes'
                    : ''} · right-click to edit points"
                  onclick={(e) => {
                    e.stopPropagation()
                    const id = clip.pathOwnerEventId ?? clip.ownerEventId
                    if (id) onSelect?.(id)
                  }}
                  oncontextmenu={(e) => {
                    e.preventDefault()
                    e.stopPropagation()
                    openMenuForPathClip(clip, e.clientX, e.clientY)
                  }}
                >
                  {clipLabel}
                </button>
              {:else if clip.kind === 'annotation'}
                <button
                  type="button"
                  class="clip draggable annotation-clip"
                  class:empty={clip.isEmpty}
                  class:sel={selectedAnnotation === clip.id}
                  class:grabbing={grabbingId === clip.id}
                  class:label-hidden={!clipLabel}
                  data-annotation-id={clip.id}
                  style="left:{secPx(clip.start)}px;width:{Math.max(secPx(clip.dur), 6)}px;{clip.isEmpty
                    ? ''
                    : `background:${track.clipColor}`}"
                  title="{clip.bodyPreview} — drag to retime · right-click to edit"
                  onpointerdown={(e) =>
                    startAnnotationPointer(e, clip, e.currentTarget.parentElement as HTMLElement)}
                  oncontextmenu={(e) => {
                    e.preventDefault()
                    e.stopPropagation()
                    openMenuForAnnotation(clip.id, e.clientX, e.clientY)
                  }}
                >
                  {clipLabel}
                </button>
              {:else if track.draggable}
                <!-- svelte-ignore a11y_no_static_element_interactions -->
                <div
                  class="clip draggable"
                  class:sel={selected === clip.id}
                  class:movement-sel={movementSelect.ids.includes(clip.id)}
                  class:grabbing={grabbingId === clip.id}
                  class:label-hidden={!clipLabel}
                  style="left:{secPx(clip.start)}px;width:{Math.max(secPx(clip.dur), 6)}px;background:{track.clipColor}"
                  title="{clip.label} — shift+click to multi-select · drag to move · drag edges to resize · right-click menu"
                  role="button"
                  tabindex="0"
                  onclick={(e) => onClipShiftClick(e, clip, track.id)}
                  onpointerdown={(e) =>
                    startClipPointer(e, clip, e.currentTarget.parentElement as HTMLElement, track.id)}
                  oncontextmenu={(e) => {
                    e.preventDefault()
                    e.stopPropagation()
                    openMenuForClip(clip.id, e.clientX, e.clientY)
                  }}
                  onkeydown={(e) => {
                    if (e.key !== 'Enter') return
                    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect()
                    openMenuForClip(clip.id, rect.left + rect.width / 2, rect.bottom + 4)
                  }}
                >
                  <!-- svelte-ignore a11y_no_static_element_interactions -->
                  <div
                    class="clip-edge start"
                    onpointerdown={(e) =>
                      startClipEdgeDrag(
                        e,
                        clip,
                        'start',
                        laneViewportEl(e.currentTarget.parentElement as HTMLElement),
                      )}
                  ></div>
                  <span class="clip-label">{clipLabel}</span>
                  <!-- svelte-ignore a11y_no_static_element_interactions -->
                  <div
                    class="clip-edge end"
                    onpointerdown={(e) =>
                      startClipEdgeDrag(
                        e,
                        clip,
                        'end',
                        laneViewportEl(e.currentTarget.parentElement as HTMLElement),
                      )}
                  ></div>
                </div>
              {:else if track.menuable}
                <button
                  type="button"
                  class="clip"
                  class:sel={selected === clip.id}
                  class:label-hidden={!clipLabel}
                  style="left:{secPx(clip.start)}px;width:{Math.max(secPx(clip.dur), 6)}px;background:{track.clipColor}"
                  title="{clip.label} — click to edit"
                  onclick={(e) => {
                    e.stopPropagation()
                    openMenuForClip(clip.id, e.clientX, e.clientY)
                  }}
                  oncontextmenu={(e) => {
                    e.preventDefault()
                    e.stopPropagation()
                    openMenuForClip(clip.id, e.clientX, e.clientY)
                  }}
                >
                  {clipLabel}
                </button>
              {:else}
                <button
                  type="button"
                  class="clip"
                  class:sel={selected === clip.id}
                  class:label-hidden={!clipLabel}
                  style="left:{secPx(clip.start)}px;width:{Math.max(secPx(clip.dur), 6)}px;background:{track.clipColor}"
                  title={clip.label}
                  onclick={(e) => {
                    e.stopPropagation()
                    onSelect?.(clip.id)
                  }}
                >
                  {clipLabel}
                </button>
              {/if}
              {/if}
            {/each}
          {/if}
          <div class="playhead" class:scrub-active={interaction?.kind === 'scrub'} style="left:{secPx(playheadSec)}px"></div>
          </div>
        </div>
      </div>
    {/each}
  </div>
</div>

<style>
  .tracks {
    overflow: hidden;
    font-size: var(--type-caption);
    display: flex;
    flex-direction: column;
  }
  .tracks.scrubbing,
  .tracks.grabbing {
    user-select: none;
  }
  .tracks.grabbing {
    cursor: grabbing;
  }
  .tracks.scrubbing .scrub-lane {
    cursor: ew-resize;
  }
  .stack {
    flex: 1;
    min-height: 0;
    overflow: hidden;
    display: flex;
    flex-direction: column;
  }
  .row {
    display: grid;
    grid-template-columns: 92px 1fr;
    border-bottom: 1px solid var(--border-neutral);
    align-items: stretch;
    flex: 1 1 0;
    min-height: var(--timeline-lane-compact);
  }
  .ruler-row {
    flex: 0 0 var(--timeline-lane-standard);
    min-height: var(--timeline-lane-standard);
    border-bottom: 1px solid var(--border-neutral-medium);
  }
  .music-row {
    flex: 1.6 1 0;
    min-height: var(--timeline-lane-tall);
  }
  .music-row-compact {
    flex: 1 1 0;
    min-height: var(--timeline-lane-compact);
  }
  .lane.music-lane {
    cursor: ew-resize;
  }
  .row-label {
    padding: 4px 8px;
    color: var(--ink);
    font-size: var(--type-caption);
    font-weight: 600;
    line-height: 1.25;
    letter-spacing: 0.03em;
    display: flex;
    align-items: center;
    border-right: 1px solid var(--border-neutral);
    background: var(--material-chrome-bg);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .row-label.material-shell-chrome {
    position: relative;
  }
  .ruler-row .row-label {
    color: var(--edge);
    font-size: var(--type-micro);
    font-weight: 500;
    letter-spacing: 0.05em;
    text-transform: uppercase;
  }
  .lane {
    position: relative;
    cursor: pointer;
    min-height: 100%;
  }
  .lane-viewport {
    overflow: hidden;
  }
  .lane-content {
    position: relative;
    min-height: 100%;
    height: 100%;
  }
  .lane-content.music-content {
    background: transparent;
    z-index: 1;
  }
  .ruler-label {
    justify-content: center;
    padding-inline: 4px;
  }
  .ruler-label :global(.zoom-stepper) {
    margin-left: 0;
    width: 100%;
  }
  .lane.scrub-lane {
    cursor: ew-resize;
  }
  .scrub-label {
    position: absolute;
    top: 2px;
    transform: translateX(-50%);
    padding: 1px 5px;
    border-radius: var(--control-radius);
    background: var(--surface-scrub-label);
    border: 1px solid var(--border-accent-medium);
    color: var(--ink);
    font-size: var(--type-micro);
    font-weight: 600;
    pointer-events: none;
    z-index: 5;
    white-space: nowrap;
  }
  .axis {
    position: absolute;
    inset: 0 8px 4px 4px;
  }
  .baseline {
    position: absolute;
    left: 0;
    right: 0;
    bottom: 10px;
    height: 1px;
    background: rgba(var(--slate-rgb), 0.45);
  }
  /* Three ruler tiers — grain shifts which time unit maps to A/B/C:
     full view: 10s / 5s / 1s · high zoom: 1s / 0.5s / 0.1s */
  .ruler-mark {
    position: absolute;
    bottom: 10px;
    width: 1px;
    transform: translateX(-50%);
    margin: 0;
  }
  .ruler-tier-a {
    height: 13px;
    background: rgba(var(--slate-rgb), 0.72);
  }
  .major-mark.ruler-tier-a {
    background: var(--lane);
  }
  .ruler-tier-b {
    height: 9px;
    background: rgba(var(--slate-rgb), 0.58);
  }
  .ruler-tier-c {
    height: 6px;
    background: rgba(var(--slate-rgb), 0.44);
  }
  .sub-major-tick,
  .second-labeled-tick {
    position: absolute;
    bottom: 0;
    transform: translateX(-50%);
    text-align: center;
  }
  .sub-major-mark,
  .second-mark {
    position: relative;
    bottom: auto;
    margin: 0 auto;
  }
  .sub-major-label {
    display: block;
    font-size: var(--type-2xs);
    font-weight: 500;
    color: var(--edge);
    white-space: nowrap;
    opacity: 0.9;
  }
  .second-label {
    display: block;
    font-size: var(--type-2xs);
    font-weight: 500;
    color: var(--edge);
    white-space: nowrap;
  }
  .major-tick {
    position: absolute;
    bottom: 0;
    transform: translateX(-50%);
    text-align: center;
  }
  .major-mark {
    position: relative;
    bottom: auto;
    margin: 0 auto 2px;
  }
  .major-label {
    display: block;
    font-size: var(--type-micro);
    color: var(--edge);
    white-space: nowrap;
  }
  .clip {
    position: absolute;
    top: 4px;
    bottom: 4px;
    border: 0;
    border-radius: var(--control-radius);
    color: var(--ink);
    font-size: inherit;
    font-weight: 500;
    padding: 0 2px;
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;
    text-align: center;
    box-sizing: border-box;
  }
  .clip.draggable {
    cursor: grab;
    justify-content: flex-start;
    padding: 0 6px;
  }
  .clip.draggable.grabbing {
    cursor: grabbing;
    opacity: 0.88;
    transform: translateY(-2px);
    box-shadow: var(--shadow-ink-clip);
    z-index: 4;
  }
  .clip.sel {
    outline: 2px solid var(--accent);
    outline-offset: 1px;
    z-index: 2;
  }
  .clip.movement-sel {
    outline: 2px dashed var(--accent);
    outline-offset: -1px;
    box-shadow: inset 0 0 0 1px color-mix(in oklab, var(--accent) 35%, transparent);
    z-index: 3;
  }
  .chip.compile {
    color: var(--accent-coral);
    font-weight: 600;
  }
  .chip.compile.choreo {
    color: var(--accent-forest);
  }
  .clip.path-clip {
    top: 2px;
    bottom: 2px;
    background: var(--surface-path-clip);
    border: 1px dashed var(--border-path-clip);
    color: var(--ink);
    font-size: var(--type-2xs);
    font-weight: 600;
    letter-spacing: 0.2px;
    cursor: pointer;
    z-index: 0;
  }
  .clip.path-clip.sel {
    background: var(--surface-path-clip-active);
    border-color: var(--track-elements);
  }
  .clip.path-clip.time-stressed {
    background: var(--surface-warn-medium);
    border: 1px dashed var(--border-warn);
    color: var(--warn);
  }
  .clip.path-clip.time-stressed.sel {
    background: color-mix(in oklab, var(--surface-warn-medium) 70%, var(--surface-path-clip-active));
    border-color: var(--warn);
  }
  .clip.annotation-clip.empty {
    top: 2px;
    bottom: 2px;
    background: color-mix(in oklab, var(--track-notes-clip) 30%, transparent);
    border: 1px dashed color-mix(in oklab, var(--track-notes) 50%, transparent);
    color: var(--ink);
    font-size: var(--type-2xs);
    font-weight: 600;
    letter-spacing: 0.2px;
    z-index: 0;
  }
  .clip.annotation-clip.empty.sel {
    background: color-mix(in oklab, var(--track-notes-clip) 45%, transparent);
    border-color: var(--track-notes);
  }
  .clip.label-hidden {
    color: transparent;
    padding: 0;
  }
  .playhead {
    position: absolute;
    top: 0;
    bottom: 0;
    width: 2px;
    background: var(--accent);
    pointer-events: none;
    z-index: 3;
    transition: width 0.08s ease;
  }
  .playhead.scrub-active {
    width: 3px;
    box-shadow: 0 0 0 1px var(--ring-accent-pulse);
  }
  @media (prefers-reduced-motion: reduce) {
    .playhead {
      transition: none;
    }
  }
  .insert-tick {
    position: absolute;
    top: 0;
    bottom: 0;
    width: 2px;
    margin-left: -1px;
    background: var(--accent-teal);
    opacity: 0.85;
    pointer-events: none;
    z-index: 2;
    box-shadow: 0 0 0 1px var(--ring-teal);
  }
  .row-label-with-tools {
    justify-content: space-between;
    gap: 4px;
  }
  .row-label-text {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .row-label-actions {
    display: flex;
    gap: 3px;
    flex-shrink: 0;
    align-items: center;
  }
  .chip {
    border: 1px solid var(--border-frost);
    background: var(--surface-frost);
    border-radius: var(--control-radius);
    padding: 1px 5px;
    font-size: var(--type-micro);
    font-weight: 600;
    color: var(--ink);
    cursor: pointer;
    line-height: 1.4;
  }
  .chip.active {
    background: var(--surface-accent-soft);
    border-color: var(--border-accent-medium);
    color: var(--accent);
  }
  .chapter-block {
    position: absolute;
    top: 4px;
    bottom: 4px;
    border-radius: var(--control-radius);
    background: var(--surface-neutral-overlay);
    border: 1px solid var(--border-neutral-medium);
    color: var(--ink);
    font-size: var(--type-micro);
    font-weight: 600;
    display: flex;
    align-items: center;
    overflow: hidden;
    cursor: grab;
    z-index: 1;
  }
  .chapter-block.grabbing {
    cursor: grabbing;
    opacity: 0.88;
    transform: translateY(-2px);
    box-shadow: var(--shadow-ink-clip);
  }
  .chapter-block.active {
    background: var(--surface-coral-chip);
    border-color: var(--border-coral-strong);
    box-shadow: inset 0 0 0 1px var(--inset-coral);
    z-index: 2;
  }
  .chapter-name {
    flex: 1;
    padding: 0 8px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    pointer-events: none;
  }
  .chapter-edge {
    position: absolute;
    top: 0;
    bottom: 0;
    width: 8px;
    cursor: ew-resize;
    z-index: 2;
  }
  .chapter-edge.start {
    left: 0;
  }
  .chapter-edge.end {
    right: 0;
  }
  .clip.draggable {
    display: flex;
    align-items: center;
    overflow: hidden;
  }
  .clip-label {
    flex: 0 1 auto;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    pointer-events: none;
  }
  .clip-edge {
    position: absolute;
    top: 0;
    bottom: 0;
    width: 6px;
    cursor: ew-resize;
    z-index: 2;
    flex-shrink: 0;
  }
  .clip-edge.start {
    left: 0;
  }
  .clip-edge.end {
    right: 0;
  }
</style>
