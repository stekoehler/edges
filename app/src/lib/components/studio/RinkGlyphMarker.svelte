<script lang="ts">
  import {
    GLYPH_SIZE_DEFAULT,
    chapterMarkerRingMetrics,
    glyphLayoutMetrics,
    glyphShapeStroke,
    glyphSymbolStroke,
    scaledSymbolNudge,
    scaledSymbolSize,
    selectionRingMetrics,
  } from '../../studio/glyphs'
  import { glyphSwatchCssVar, GLYPH_OUTLINE_COLOR_DEFAULT, type GlyphSpec, type GlyphSwatchId } from '../../studio/glyphRegistry'
  import GlyphContainerShapeGraphic from './GlyphContainerShapeGraphic.svelte'

  interface Props {
    spec: GlyphSpec
    x: number
    y: number
    selected?: boolean
    interactive?: boolean
    pathAnchor?: boolean
    variant?: 'marker' | 'ghost'
    scale?: number
    outline?: boolean
    outlineColor?: GlyphSwatchId
    glow?: boolean
    /** Outer ring stroke for chapter progression (theme progress ladder). */
    chapterRingColor?: string | null
    /** UI density multiplier (Default 1, Large ~1.35). */
    uiScale?: number
    class?: string
  }

  let {
    spec,
    x,
    y,
    selected = false,
    interactive = false,
    pathAnchor = false,
    variant = 'marker',
    scale = GLYPH_SIZE_DEFAULT,
    outline = false,
    outlineColor = GLYPH_OUTLINE_COLOR_DEFAULT,
    glow = true,
    chapterRingColor = null,
    uiScale = 1,
    class: className = '',
  }: Props = $props()

  const ghost = $derived(variant === 'ghost')
  const shapeCss = $derived(glyphSwatchCssVar(spec.shapeColor))
  const symbolCss = $derived(glyphSwatchCssVar(spec.symbolColor))
  const outlineCss = $derived(glyphSwatchCssVar(outlineColor))
  const markerClass = $derived(
    `${className} ${pathAnchor ? 'path-anchor-marker' : ''}`.trim(),
  )
  const layout = $derived(glyphLayoutMetrics(ghost, scale, uiScale))
  const symbolNudge = $derived(scaledSymbolNudge(spec.symbol, scale, spec.shape, uiScale))
  const symbolSize = $derived(scaledSymbolSize(spec.symbol, spec.shape, ghost, scale, uiScale))
  const shapeStroke = $derived(glyphShapeStroke(ghost, scale, outline, shapeCss, outlineCss))
  const symbolStroke = $derived(glyphSymbolStroke(ghost, scale, outline, outlineCss))
  const chapterRing = $derived(
    chapterRingColor && !ghost ? chapterMarkerRingMetrics(scale, ghost, uiScale) : null,
  )
  const selectionRing = $derived(
    selected && !ghost
      ? selectionRingMetrics(scale, ghost, uiScale, chapterRing?.outerRadius ?? null)
      : null,
  )
  const shapeFill = $derived(
    ghost
      ? spec.shape === 'circle'
        ? 'var(--surface-popover)'
        : spec.shape === 'square'
          ? 'var(--fill-forest-deep)'
          : 'var(--fill-accent-medium)'
      : shapeCss,
  )
</script>

{#if spec.shape === 'none' && spec.symbol}
  {#if chapterRing}
    <circle
      cx={x}
      cy={y}
      r={chapterRing.radius}
      class="chapter-marker-ring"
      fill="none"
      stroke={chapterRingColor}
      stroke-width={chapterRing.strokeWidth}
      pointer-events="none"
    />
  {/if}
  {#if selectionRing}
    <circle
      cx={x}
      cy={y}
      r={selectionRing.radius}
      class="selection-ring"
      fill="none"
      stroke="var(--accent)"
      stroke-width={selectionRing.strokeWidth}
      pointer-events="none"
    />
  {/if}
  <text
    class={markerClass}
    class:drag-target={interactive || selected}
    class:marker-glow={glow && !ghost}
    class:marker-selected-glow={selected && !ghost}
    class:path-anchor-marker={pathAnchor}
    x={x + symbolNudge.dx}
    y={y + symbolNudge.dy}
    text-anchor="middle"
    dominant-baseline="central"
    font-size={symbolSize}
    font-weight="700"
    fill={symbolCss}
    stroke={symbolStroke.stroke}
    stroke-width={symbolStroke.width}
    paint-order="stroke fill"
    font-family="'Nunito Sans', 'Segoe UI Symbol', system-ui, sans-serif"
  >{spec.symbol}</text>
{:else}
  <g
    class={markerClass}
    class:drag-target={interactive || selected}
    class:marker-glow={glow && !ghost}
    class:marker-selected-glow={selected && !ghost}
    class:path-anchor-marker={pathAnchor}
  >
    {#if chapterRing}
      <circle
        cx={x}
        cy={y}
        r={chapterRing.radius}
        class="chapter-marker-ring"
        fill="none"
        stroke={chapterRingColor}
        stroke-width={chapterRing.strokeWidth}
        pointer-events="none"
      />
    {/if}
    {#if selectionRing}
      <circle
        cx={x}
        cy={y}
        r={selectionRing.radius}
        class="selection-ring"
        fill="none"
        stroke="var(--accent)"
        stroke-width={selectionRing.strokeWidth}
        pointer-events="none"
      />
    {/if}
    {#if spec.shape !== 'none'}
      <GlyphContainerShapeGraphic
        shape={spec.shape}
        cx={x}
        cy={y}
        layout={{ radius: layout.radius, squareHalf: layout.squareHalf }}
        fill={shapeFill}
        {shapeStroke}
      />
    {/if}
    {#if spec.symbol}
      <text
        x={x + symbolNudge.dx}
        y={y + symbolNudge.dy}
        text-anchor="middle"
        dominant-baseline="middle"
        alignment-baseline="middle"
        font-size={symbolSize}
        font-weight="700"
        fill={symbolCss}
        stroke={symbolStroke.stroke}
        stroke-width={symbolStroke.width}
        paint-order="stroke fill"
        font-family="'Nunito Sans', 'Segoe UI Symbol', system-ui, sans-serif"
      >{spec.symbol}</text>
    {/if}
  </g>
{/if}
