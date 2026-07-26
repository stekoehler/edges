<script lang="ts">
  import { beatRulerTicks } from '../../music/beatMap'
  import { computeWaveformPeaks, peakAtSec, type WaveformPeaks } from '../../music/waveform'
  import { readUiScaleMultiplierFromDocument } from '../../studio/uiScale'
  import { studioTheme } from '../../store'
  import type { BeatMapEntry } from '../../types'

  interface Props {
    audioBlob?: Blob | null
    audioRef?: string
    durationSec: number
    viewStartSec?: number
    visibleSec?: number
    viewportWidth?: number
    beatMap?: BeatMapEntry[]
    showBeatGrid?: boolean
  }

  let {
    audioBlob = null,
    audioRef,
    durationSec,
    viewStartSec = 0,
    visibleSec = durationSec,
    viewportWidth = 0,
    beatMap = [],
    showBeatGrid = false,
  }: Props = $props()

  let laneEl: HTMLDivElement | undefined = $state()
  let canvasEl: HTMLCanvasElement | undefined = $state()
  let peaks = $state<WaveformPeaks | null>(null)
  let decoding = $state(false)
  let laneHeight = $state(40)
  let themeRevision = $state(0)

  studioTheme.subscribe(() => {
    themeRevision += 1
  })

  const hasAudio = $derived(Boolean(audioBlob && audioRef))
  const beatTicks = $derived(
    showBeatGrid && beatMap?.length ? beatRulerTicks(beatMap, durationSec) : [],
  )

  function tickLeftPx(sec: number): number {
    if (visibleSec <= 0 || viewportWidth <= 0) return 0
    return ((sec - viewStartSec) / visibleSec) * viewportWidth
  }

  function themeColor(name: string): string {
    if (typeof document === 'undefined') return ''
    return getComputedStyle(document.documentElement).getPropertyValue(name).trim()
  }

  $effect(() => {
    const blob = audioBlob
    const ref = audioRef
    if (!blob || !ref) {
      peaks = null
      return
    }
    let cancelled = false
    decoding = true
    void computeWaveformPeaks(blob, ref, 1600).then((result) => {
      if (!cancelled) peaks = result
      decoding = false
    })
    return () => {
      cancelled = true
    }
  })

  $effect(() => {
    if (!laneEl) return
    const ro = new ResizeObserver((entries) => {
      const h = entries[0]?.contentRect.height ?? 0
      if (h > 0) laneHeight = h
    })
    ro.observe(laneEl)
    laneHeight = laneEl.clientHeight
    return () => ro.disconnect()
  })

  $effect(() => {
    void themeRevision
    const canvas = canvasEl
    const width = viewportWidth > 0 ? viewportWidth : laneEl?.clientWidth ?? 0
    if (!canvas || width < 1) return

    const dpr = window.devicePixelRatio || 1
    const height = laneHeight || 40
    const canvasW = Math.min(16384, Math.floor(width * dpr))
    const canvasH = Math.floor(height * dpr)
    canvas.width = canvasW
    canvas.height = canvasH

    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const scaleX = canvasW / (width * dpr)
    ctx.setTransform(dpr * scaleX, 0, 0, dpr, 0, 0)
    ctx.clearRect(0, 0, width, height)

    const mid = height * 0.5
    ctx.strokeStyle = themeColor('--beat-grid')
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.moveTo(0, mid)
    ctx.lineTo(width, mid)
    ctx.stroke()

    if (!peaks?.peaks.length) {
      if (!hasAudio) {
        ctx.fillStyle = themeColor('--fill-slate-medium')
        ctx.font = `${Math.round(10 * readUiScaleMultiplierFromDocument())}px system-ui, sans-serif`
        ctx.textAlign = 'center'
        ctx.fillText('Attach music to show waveform', width / 2, mid + 4)
      } else if (decoding) {
        ctx.fillStyle = themeColor('--fill-slate-strong')
        ctx.font = `${Math.round(10 * readUiScaleMultiplierFromDocument())}px system-ui, sans-serif`
        ctx.textAlign = 'center'
        ctx.fillText('Decoding waveform…', width / 2, mid + 4)
      }
      return
    }

    const vis = Math.max(visibleSec, 0.001)
    const viewEnd = Math.min(durationSec, viewStartSec + vis)
    const amp = height * 0.42
    const columns = Math.min(Math.ceil(width), 4000)

    ctx.fillStyle = themeColor('--surface-waveform-played')
    for (let col = 0; col < columns; col++) {
      const x0 = (col / columns) * width
      const x1 = ((col + 1) / columns) * width
      const t0 = viewStartSec + (col / columns) * vis
      const t1 = viewStartSec + ((col + 1) / columns) * vis
      if (t1 < 0 || t0 > durationSec) continue
      let peak = 0
      const samples = 4
      for (let s = 0; s < samples; s++) {
        const t = t0 + ((s + 0.5) / samples) * (t1 - t0)
        peak = Math.max(peak, peakAtSec(peaks.peaks, durationSec, t))
      }
      const h = Math.max(1, peak * amp)
      ctx.fillRect(x0, mid - h, Math.max(1, x1 - x0), h * 2)
    }

    void viewEnd
  })
</script>

<div class="wave-lane" bind:this={laneEl}>
  <canvas class="wave-canvas" bind:this={canvasEl} aria-hidden="true"></canvas>
  {#if beatTicks.length && viewportWidth > 0}
    <div class="beat-overlay" aria-hidden="true">
      {#each beatTicks as tick (tick.sec + tick.kind)}
        {@const left = tickLeftPx(tick.sec)}
        {#if left >= -2 && left <= viewportWidth + 2}
          {#if tick.kind === 'beat'}
            <div class="beat-tick" style="left:{left}px"></div>
          {:else}
            <div class="bar-tick" style="left:{left}px">
              {#if tick.label}
                <span class="bar-label data">{tick.label}</span>
              {/if}
            </div>
          {/if}
        {/if}
      {/each}
    </div>
  {/if}
</div>

<style>
  .wave-lane {
    position: absolute;
    inset: 0;
    overflow: hidden;
    z-index: 0;
    pointer-events: none;
    background: linear-gradient(
      180deg,
      var(--surface-waveform-shine-start) 0%,
      var(--surface-waveform-shine-end) 100%
    );
  }
  .wave-canvas {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    display: block;
  }
  .beat-overlay {
    position: absolute;
    inset: 0;
    z-index: 2;
  }
  .beat-tick {
    position: absolute;
    top: 0;
    bottom: 0;
    width: 1px;
    background: var(--beat-grid);
    transform: translateX(-50%);
  }
  .bar-tick {
    position: absolute;
    top: 0;
    bottom: 0;
    width: 1px;
    background: var(--surface-scrub-handle);
    transform: translateX(-50%);
  }
  .bar-label {
    position: absolute;
    top: 2px;
    left: 3px;
    font-size: var(--type-micro);
    color: rgba(var(--ink-rgb), 0.85);
    font-weight: 600;
    white-space: nowrap;
  }
</style>
