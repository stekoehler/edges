<script lang="ts">
  import CanvasCrossGrid from './CanvasCrossGrid.svelte'
  import RinkIceGrid from './RinkIceGrid.svelte'
  import IceCoverageHeatmap from './IceCoverageHeatmap.svelte'
  import ProgramMap from './ProgramMap.svelte'
  import RinkSheet from './RinkSheet.svelte'
  import { activeChapter, programDesignSpeedMps, program, studioConfig } from '../../store'
  import { canvasRinkScale } from '../../studio/canvasView'
  import { computeIceCoverage } from '../../studio/iceCoverage'
  import type { ProgramChapter, ProgramDocument } from '../../types'

  interface Props {
    doc: ProgramDocument
    selected?: string | null
    drawMode?: boolean
    playheadSec?: number
    isPlaying?: boolean
    onSelect?: (id: string) => void
  }

  let {
    doc,
    selected = null,
    drawMode = false,
    playheadSec = 0,
    isPlaying = false,
    onSelect,
  }: Props = $props()

  let rinkScale = $state(14)
  let chapterFilter = $state<ProgramChapter | null>(null)
  let speedMps = $state(5.5)
  let showHeatmap = $state(false)
  let liveDoc = $state<ProgramDocument | null>(null)

  canvasRinkScale.subscribe((v) => {
    rinkScale = v
  })
  activeChapter.subscribe((v) => {
    chapterFilter = v
  })
  programDesignSpeedMps.subscribe((v) => {
    speedMps = v
  })
  studioConfig.subscribe((v) => {
    showHeatmap = v.showIceCoverageHeatmap
  })
  program.subscribe((v) => {
    liveDoc = v
  })

  const widthPx = $derived(60 * rinkScale)
  const heightPx = $derived(30 * rinkScale)
  const coverage = $derived(
    showHeatmap && liveDoc?.events?.length
      ? computeIceCoverage(liveDoc.events, { speedMps })
      : null,
  )
</script>

<div class="rink-stack">
  <div class="rink-origin" style="width:{widthPx}px;height:{heightPx}px">
    <CanvasCrossGrid />
    <RinkSheet scale={rinkScale} />
    <RinkIceGrid />
    {#if coverage?.heatmap}
      <IceCoverageHeatmap heatmap={coverage.heatmap} scale={rinkScale} />
    {/if}
    <ProgramMap
      {doc}
      scale={rinkScale}
      {selected}
      {drawMode}
      {chapterFilter}
      {playheadSec}
      {isPlaying}
      {onSelect}
    />
  </div>
</div>

<style>
  .rink-stack {
    position: relative;
  }
  .rink-origin {
    position: relative;
  }
</style>
