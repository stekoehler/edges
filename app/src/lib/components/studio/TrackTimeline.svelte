<script lang="ts">
  import { formatTimelineSec, TRACK_LANES } from '../../studio/colors'
  import { CHAPTER_MIN_DURATION_SEC } from '../../studio/chapters'
  import { pathConnectorClips } from '../../studio/pathTimeline'
  import {
    activeChapter,
    activeChapterId,
    addChapter,
    beginSpatialEdit,
    clearChapterFilter,
    glideSpeedMps,
    openChapterMenu,
    openElementMenu,
    reportTimelinePlacementFeedback,
    toggleActiveChapter,
    updateChapter,
  } from '../../store'
  import type { ProgramChapter, ProgramDocument } from '../../types'

  interface Props {
    doc: ProgramDocument
    playheadSec?: number
    nextInsertSec?: number | null
    selected?: string | null
    onSelect?: (id: string) => void
    onSeek?: (sec: number) => void
    onMoveEvent?: (id: string, startSec: number) => void
  }

  let {
    doc,
    playheadSec = 0,
    nextInsertSec = null,
    selected = null,
    onSelect,
    onSeek,
    onMoveEvent,
  }: Props = $props()

  const duration = $derived(doc.music.durationSec)

  let interaction = $state<
    | { kind: 'scrub'; laneEl: HTMLElement }
    | {
        kind: 'grab'
        id: string
        laneEl: HTMLElement
        startX: number
        origStart: number
        dur: number
      }
    | null
  >(null)

  let chapterDrag = $state<{
    id: string
    edge: 'start' | 'end'
    laneEl: HTMLElement
    startX: number
    origStart: number
    origEnd: number
  } | null>(null)

  let scrubSec = $state<number | null>(null)
  let grabbingId = $state<string | null>(null)

  let filterChapter = $state<ProgramChapter | null>(null)
  let activeChapterKey = $state<string | null>(null)
  let speedMps = $state(5.5)

  activeChapter.subscribe((v) => {
    filterChapter = v
  })
  activeChapterId.subscribe((v) => {
    activeChapterKey = v
  })
  glideSpeedMps.subscribe((v) => {
    speedMps = v
  })

  const chapters = $derived(doc.chapters ?? [])

  const majorStep = $derived(duration > 120 ? 20 : 10)
  const minorStep = $derived(majorStep / 2)

  const majorTicks = $derived(
    Array.from({ length: Math.floor(duration / majorStep) + 1 }, (_, i) => i * majorStep),
  )
  const minorTicks = $derived(
    Array.from({ length: Math.floor(duration / minorStep) + 1 }, (_, i) => i * minorStep).filter(
      (t) => t % majorStep !== 0,
    ),
  )

  type Clip = {
    id: string
    start: number
    dur: number
    label: string
    kind?: 'event' | 'path'
    ownerEventId?: string
    pathOwnerEventId?: string
    targetEventId?: string
  }

  type Track = {
    id: keyof typeof TRACK_LANES
    label: string
    laneColor: string
    clipColor: string
    height: number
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
        dur: e.time.durationSec ?? 1.2,
        label: e.element!.code,
      }))

    const steps = doc.events
      .filter((e) => ['transition', 'step', 'choreo'].includes(e.kind))
      .map((e) => ({
        id: e.id,
        start: e.time.startSec,
        dur: e.time.durationSec ?? 2,
        label: e.label?.slice(0, 12) ?? e.kind,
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
    }))

    const theat = doc.events
      .filter((e) => e.kind === 'theatrical')
      .map((e) => ({
        id: e.id,
        start: e.time.startSec,
        dur: e.time.durationSec ?? 2,
        label: e.label?.slice(0, 16) ?? e.beat?.intent?.split('.').pop() ?? 'beat',
      }))

    const expr = (doc.annotations ?? []).map((a) => ({
      id: a.id,
      start: a.atSec ?? 0,
      dur: 1.5,
      label: a.role.slice(0, 8),
    }))

    const phraseClips = (doc.music.phrases ?? []).map((p, i) => {
      const next = doc.music.phrases![i + 1]
      const end = next?.startSec ?? duration
      return {
        id: p.id,
        start: p.startSec,
        dur: end - p.startSec,
        label: p.label,
      }
    })

    const lane = (
      id: keyof typeof TRACK_LANES,
      height: number,
      clips: Clip[],
      draggable = false,
      menuable = false,
    ) => ({
      id,
      label: TRACK_LANES[id].label,
      laneColor: TRACK_LANES[id].color,
      clipColor: TRACK_LANES[id].clip,
      height,
      draggable,
      menuable,
      clips,
    })

    return [
      lane('ruler', 30, []),
      lane('chapters', 28, []),
      lane('elements', 26, el, true, true),
      lane('paths', 18, pathClips, false, false),
      lane('steps', 22, steps, true, true),
      lane('theatrical', 20, theat, true, true),
      lane('expression', 18, expr),
      lane('music', 24, phraseClips),
    ]
  })

  function pct(sec: number) {
    return (sec / duration) * 100
  }

  function clipInChapter(clip: Clip, chapter: ProgramChapter | null): boolean {
    if (!chapter) return true
    const end = clip.start + clip.dur
    return clip.start < chapter.endSec && end > chapter.startSec
  }

  function seekAtClientX(clientX: number, laneEl: HTMLElement) {
    const rect = laneEl.getBoundingClientRect()
    const p = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width))
    const sec = Math.round(p * duration * 10) / 10
    scrubSec = sec
    onSeek?.(sec)
  }

  function onLanePointerDown(e: PointerEvent, laneEl: HTMLElement) {
    if (e.button !== 0 || interaction || chapterDrag) return
    const target = e.target as HTMLElement
    if (target.closest('.clip, .chapter-block, .chapter-edge, .scrub-label')) return
    e.preventDefault()
    interaction = { kind: 'scrub', laneEl }
    seekAtClientX(e.clientX, laneEl)
    laneEl.setPointerCapture(e.pointerId)
  }

  function onAddChapter() {
    addChapter()
  }

  function onChapterClick(e: MouseEvent, chapter: ProgramChapter) {
    e.stopPropagation()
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
      startX: e.clientX,
      origStart: chapter.startSec,
      origEnd: chapter.endSec,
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

  function openMenuForClip(clipId: string, clientX: number, clientY: number, ownerEventId?: string) {
    const id = ownerEventId ?? clipId
    const ev = doc.events.find((e) => e.id === id)
    const rinkPos = ev?.exit?.pos ?? ev?.entry?.pos ?? { x: 0, y: 0 }
    onSelect?.(id)
    openElementMenu({ clientX, clientY, rinkPos, targetEventId: id })
  }

  function startClipPointer(e: PointerEvent, clip: Clip, laneEl: HTMLElement) {
    if (e.button !== 0 || clip.kind === 'path') return
    e.stopPropagation()
    e.preventDefault()
    beginSpatialEdit()
    grabbingId = clip.id
    onSelect?.(clip.id)
    interaction = {
      kind: 'grab',
      id: clip.id,
      laneEl,
      startX: e.clientX,
      origStart: clip.start,
      dur: clip.dur,
    }
    ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
  }

  function onWindowPointerMove(e: PointerEvent) {
    if (chapterDrag) {
      const rect = chapterDrag.laneEl.getBoundingClientRect()
      const dt = ((e.clientX - chapterDrag.startX) / rect.width) * duration
      if (chapterDrag.edge === 'start') {
        const next = Math.max(
          0,
          Math.min(chapterDrag.origEnd - CHAPTER_MIN_DURATION_SEC, chapterDrag.origStart + dt),
        )
        updateChapter(chapterDrag.id, { startSec: next }, { recordHistory: false })
      } else {
        const next = Math.max(
          chapterDrag.origStart + CHAPTER_MIN_DURATION_SEC,
          Math.min(duration, chapterDrag.origEnd + dt),
        )
        updateChapter(chapterDrag.id, { endSec: next }, { recordHistory: false })
      }
      return
    }

    if (interaction?.kind === 'scrub') {
      seekAtClientX(e.clientX, interaction.laneEl)
      return
    }

    if (interaction?.kind === 'grab') {
      const rect = interaction.laneEl.getBoundingClientRect()
      const dt = ((e.clientX - interaction.startX) / rect.width) * duration
      const maxStart = Math.max(0, duration - interaction.dur * 0.25)
      const next = Math.max(0, Math.min(maxStart, interaction.origStart + dt))
      onMoveEvent?.(interaction.id, next)
    }
  }

  function onWindowPointerUp() {
    if (chapterDrag) {
      chapterDrag = null
      return
    }
    if (interaction?.kind === 'grab') {
      reportTimelinePlacementFeedback(interaction.id)
      grabbingId = null
    }
    if (interaction?.kind === 'scrub') {
      scrubSec = null
    }
    interaction = null
  }
</script>

<svelte:window onpointermove={onWindowPointerMove} onpointerup={onWindowPointerUp} />

<div class="tracks pane-fill" class:scrubbing={interaction?.kind === 'scrub'} class:grabbing={!!grabbingId}>
  <div class="stack">
    {#each tracks as track (track.id)}
      <div class="row" class:ruler-row={track.id === 'ruler'} style="--lane:{track.laneColor}; min-height:{track.height}px">
        {#if track.id === 'chapters'}
          <div class="row-label chapter-label">
            <span>{track.label}</span>
            <div class="chapter-tools">
              <button type="button" class="chip" title="Add chapter at playhead" onclick={onAddChapter}>+</button>
              {#if filterChapter}
                <button type="button" class="chip active" title="Show full program" onclick={clearChapterFilter}>
                  All
                </button>
              {/if}
            </div>
          </div>
        {:else}
          <div class="row-label">{track.label}</div>
        {/if}
        <!-- svelte-ignore a11y_no_static_element_interactions -->
        <div
          class="lane"
          class:axis-lane={track.id === 'ruler'}
          class:chapter-lane={track.id === 'chapters'}
          class:scrub-lane={track.id === 'ruler'}
          onpointerdown={(e) => onLanePointerDown(e, e.currentTarget)}
        >
          {#if track.id === 'ruler'}
            <div class="axis">
              <div class="baseline"></div>
              {#each minorTicks as t}
                <div class="minor-tick" style="left:{pct(t)}%"></div>
              {/each}
              {#each majorTicks as t}
                <div class="major-tick" style="left:{pct(t)}%">
                  <div class="major-mark"></div>
                  <span class="major-label data">{formatTimelineSec(t)}</span>
                </div>
              {/each}
              {#if nextInsertSec != null}
                <div
                  class="insert-tick"
                  style="left:{pct(nextInsertSec)}%"
                  title="Next placement at {formatTimelineSec(nextInsertSec)}"
                ></div>
              {/if}
            </div>
            {#if scrubSec != null}
              <div class="scrub-label data" style="left:{pct(scrubSec)}%">
                {formatTimelineSec(scrubSec)}
              </div>
            {/if}
          {:else if track.id === 'chapters'}
            {#each chapters as chapter (chapter.id)}
              <!-- svelte-ignore a11y_no_static_element_interactions -->
              <div
                class="chapter-block"
                class:active={activeChapterKey === chapter.id}
                style="left:{pct(chapter.startSec)}%;width:{Math.max(pct(chapter.endSec - chapter.startSec), 1.5)}%"
                title="{chapter.label} — click to focus · drag edges to resize · right-click to edit"
                role="button"
                tabindex="0"
                onclick={(e) => onChapterClick(e, chapter)}
                oncontextmenu={(e) => onChapterContext(e, chapter)}
                onkeydown={(e) => e.key === 'Enter' && toggleActiveChapter(chapter.id)}
              >
                <!-- svelte-ignore a11y_no_static_element_interactions -->
                <div
                  class="chapter-edge start"
                  onpointerdown={(e) =>
                    startChapterEdgeDrag(e, chapter, 'start', e.currentTarget.parentElement?.parentElement as HTMLElement)}
                ></div>
                <span class="chapter-name">{chapter.label}</span>
                <!-- svelte-ignore a11y_no_static_element_interactions -->
                <div
                  class="chapter-edge end"
                  onpointerdown={(e) =>
                    startChapterEdgeDrag(e, chapter, 'end', e.currentTarget.parentElement?.parentElement as HTMLElement)}
                ></div>
              </div>
            {/each}
          {:else}
            {#each track.clips as clip (clip.id)}
              {#if clipInChapter(clip, filterChapter)}
              {#if clip.kind === 'path'}
                <button
                  type="button"
                  class="clip path-clip"
                  class:sel={selected === (clip.pathOwnerEventId ?? clip.ownerEventId)}
                  style="left:{pct(clip.start)}%;width:{pct(clip.dur)}%"
                  title="{clip.label} glide after prior element · right-click to edit points"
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
                  {clip.label}
                </button>
              {:else if track.draggable}
                <!-- svelte-ignore a11y_no_static_element_interactions -->
                <div
                  class="clip draggable"
                  class:sel={selected === clip.id}
                  class:grabbing={grabbingId === clip.id}
                  style="left:{pct(clip.start)}%;width:{Math.max(pct(clip.dur), 1.2)}%;background:{track.clipColor}"
                  title="{clip.label} — press to grab · drag · release to drop · right-click to edit"
                  role="button"
                  tabindex="0"
                  onpointerdown={(e) => startClipPointer(e, clip, e.currentTarget.parentElement as HTMLElement)}
                  oncontextmenu={(e) => {
                    e.preventDefault()
                    e.stopPropagation()
                    openMenuForClip(clip.id, e.clientX, e.clientY)
                  }}
                  onkeydown={(e) => e.key === 'Enter' && openMenuForClip(clip.id, 0, 0)}
                >
                  {clip.label}
                </div>
              {:else if track.menuable}
                <button
                  type="button"
                  class="clip"
                  class:sel={selected === clip.id}
                  style="left:{pct(clip.start)}%;width:{Math.max(pct(clip.dur), 1.2)}%;background:{track.clipColor}"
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
                  {clip.label}
                </button>
              {:else}
                <button
                  type="button"
                  class="clip"
                  class:sel={selected === clip.id}
                  style="left:{pct(clip.start)}%;width:{Math.max(pct(clip.dur), 1.2)}%;background:{track.clipColor}"
                  title={clip.label}
                  onclick={(e) => {
                    e.stopPropagation()
                    onSelect?.(clip.id)
                  }}
                >
                  {clip.label}
                </button>
              {/if}
              {/if}
            {/each}
          {/if}
          <div class="playhead" class:scrub-active={interaction?.kind === 'scrub'} style="left:{pct(playheadSec)}%"></div>
        </div>
      </div>
    {/each}
  </div>
</div>

<style>
  .tracks {
    overflow: hidden;
    font-size: 9px;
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
    grid-template-columns: 72px 1fr;
    border-bottom: 1px solid rgba(185, 215, 234, 0.35);
    align-items: stretch;
    flex: 0 0 auto;
  }
  .ruler-row {
    border-bottom: 1px solid rgba(100, 109, 120, 0.35);
  }
  .row-label {
    padding: 2px 6px;
    color: var(--lane);
    font-size: 7px;
    font-weight: 500;
    line-height: 1.2;
    display: flex;
    align-items: center;
    border-right: 2px solid var(--lane);
    background: rgba(255, 255, 255, 0.12);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .lane {
    position: relative;
    cursor: pointer;
    min-height: 100%;
  }
  .lane.scrub-lane {
    cursor: ew-resize;
  }
  .scrub-label {
    position: absolute;
    top: 2px;
    transform: translateX(-50%);
    padding: 1px 5px;
    border-radius: 3px;
    background: rgba(204, 88, 74, 0.92);
    color: #fff;
    font-size: 8px;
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
    background: rgba(100, 109, 120, 0.45);
  }
  .minor-tick {
    position: absolute;
    bottom: 10px;
    width: 1px;
    height: 4px;
    background: rgba(100, 109, 120, 0.3);
    transform: translateX(-50%);
  }
  .major-tick {
    position: absolute;
    bottom: 0;
    transform: translateX(-50%);
    text-align: center;
  }
  .major-mark {
    width: 1px;
    height: 12px;
    background: var(--lane);
    margin: 0 auto 2px;
  }
  .major-label {
    display: block;
    font-size: 8px;
    color: var(--edge);
    white-space: nowrap;
  }
  .clip {
    position: absolute;
    top: 4px;
    bottom: 4px;
    border: 0;
    border-radius: 3px;
    color: var(--ink);
    font-size: inherit;
    font-weight: 500;
    padding: 0 5px;
    overflow: hidden;
    white-space: nowrap;
    cursor: pointer;
  }
  .clip.draggable {
    cursor: grab;
  }
  .clip.draggable.grabbing {
    cursor: grabbing;
    opacity: 0.88;
    transform: translateY(-2px);
    box-shadow: 0 4px 10px rgba(46, 74, 99, 0.22);
    z-index: 4;
  }
  .clip.sel {
    outline: 2px solid var(--ink);
    outline-offset: 1px;
    z-index: 2;
  }
  .clip.path-clip {
    top: 2px;
    bottom: 2px;
    background: rgba(118, 159, 205, 0.14);
    border: 1px dashed rgba(118, 159, 205, 0.65);
    color: var(--edge);
    font-size: 7px;
    font-weight: 600;
    letter-spacing: 0.2px;
    cursor: pointer;
    z-index: 0;
  }
  .clip.path-clip.sel {
    background: rgba(118, 159, 205, 0.24);
    border-color: var(--accent);
  }
  .playhead {
    position: absolute;
    top: 0;
    bottom: 0;
    width: 2px;
    background: var(--accent-coral);
    pointer-events: none;
    z-index: 3;
    transition: width 0.08s ease;
  }
  .playhead.scrub-active {
    width: 3px;
    box-shadow: 0 0 0 1px rgba(204, 88, 74, 0.35);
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
    box-shadow: 0 0 0 1px rgba(4, 191, 173, 0.25);
  }
  .chapter-label {
    flex-direction: column;
    align-items: flex-start;
    gap: 3px;
    padding-top: 4px;
    padding-bottom: 4px;
  }
  .chapter-tools {
    display: flex;
    gap: 3px;
    flex-wrap: wrap;
  }
  .chip {
    border: 1px solid rgba(185, 215, 234, 0.55);
    background: rgba(255, 255, 255, 0.45);
    border-radius: 4px;
    padding: 1px 5px;
    font-size: 8px;
    font-weight: 600;
    color: var(--ink);
    cursor: pointer;
    line-height: 1.4;
  }
  .chip.active {
    background: rgba(204, 88, 74, 0.2);
    border-color: rgba(204, 88, 74, 0.55);
    color: var(--accent-coral);
  }
  .chapter-lane {
    background: rgba(90, 107, 138, 0.06);
  }
  .chapter-block {
    position: absolute;
    top: 4px;
    bottom: 4px;
    border-radius: 4px;
    background: rgba(90, 107, 138, 0.28);
    border: 1px solid rgba(90, 107, 138, 0.45);
    color: var(--ink);
    font-size: 8px;
    font-weight: 600;
    display: flex;
    align-items: center;
    overflow: hidden;
    cursor: pointer;
    z-index: 1;
  }
  .chapter-block.active {
    background: rgba(204, 88, 74, 0.22);
    border-color: rgba(204, 88, 74, 0.65);
    box-shadow: inset 0 0 0 1px rgba(204, 88, 74, 0.25);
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
</style>
