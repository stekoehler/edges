<script lang="ts">
  import CanvasCrossGrid from './CanvasCrossGrid.svelte'
  import ProgramMap from './ProgramMap.svelte'
  import RinkSheet from './RinkSheet.svelte'
  import { activeChapter } from '../../store'
  import { canvasRinkScale } from '../../studio/canvasView'
  import type { ProgramChapter, ProgramDocument } from '../../types'

  interface Props {
    doc: ProgramDocument
    selected?: string | null
    drawMode?: boolean
    onSelect?: (id: string) => void
  }

  let { doc, selected = null, drawMode = false, onSelect }: Props = $props()

  let rinkScale = $state(14)
  let chapterFilter = $state<ProgramChapter | null>(null)

  canvasRinkScale.subscribe((v) => {
    rinkScale = v
  })
  activeChapter.subscribe((v) => {
    chapterFilter = v
  })

  const widthPx = $derived(60 * rinkScale)
  const heightPx = $derived(30 * rinkScale)
</script>

<div class="rink-stack">
  <div class="rink-origin" style="width:{widthPx}px;height:{heightPx}px">
    <CanvasCrossGrid scale={rinkScale} />
    <RinkSheet scale={rinkScale} />
    <ProgramMap {doc} scale={rinkScale} {selected} {drawMode} {chapterFilter} {onSelect} />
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
