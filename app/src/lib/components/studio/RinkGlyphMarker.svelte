<script lang="ts">
  import {
    GLYPH_SIZE_DEFAULT,
    chapterMarkerRingMetrics,
    glyphLayoutMetrics,
    glyphShapeStroke,
    glyphSymbolStroke,
    scaledSymbolNudge,
    scaledSymbolSize,
  } from '../../studio/glyphs'
  import {
    diamondPoints,
    invertedTrianglePoints,
    regularPolygonPoints,
    starPoints,
    trianglePoints,
  } from '../../studio/glyphShapeGeometry'
  import { glyphSwatchCssVar, GLYPH_OUTLINE_COLOR_DEFAULT, type GlyphSpec, type GlyphSwatchId } from '../../studio/glyphRegistry'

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
  const symbolNudge = $derived(scaledSymbolNudge(spec.symbol, scale))
  const symbolSize = $derived(scaledSymbolSize(spec.symbol, spec.shape, ghost, scale, uiScale))
  const shapeStroke = $derived(glyphShapeStroke(ghost, scale, outline, shapeCss, outlineCss))
  const symbolStroke = $derived(glyphSymbolStroke(ghost, scale, outline, outlineCss))
  const chapterRing = $derived(
    chapterRingColor && !ghost ? chapterMarkerRingMetrics(scale, ghost, uiScale) : null,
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
  <text
    class={markerClass}
    class:drag-target={interactive || selected}
    class:marker-glow={glow && !ghost}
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
    {#if spec.shape === 'circle'}
      <circle
        cx={x}
        cy={y}
        r={layout.radius}
        fill={ghost ? 'var(--surface-popover)' : shapeCss}
        stroke={shapeStroke.stroke}
        stroke-width={shapeStroke.width}
      />
    {:else if spec.shape === 'square'}
      <rect
        x={x - layout.squareHalf}
        y={y - layout.squareHalf}
        width={layout.squareHalf * 2}
        height={layout.squareHalf * 2}
        rx={(ghost ? 1.5 : 1) * scale}
        fill={ghost ? 'var(--fill-forest-deep)' : shapeCss}
        stroke={shapeStroke.stroke}
        stroke-width={shapeStroke.width}
      />
    {:else if spec.shape === 'triangle'}
      <polygon
        points={trianglePoints(x, y, layout.radius)}
        fill={ghost ? 'var(--fill-accent-medium)' : shapeCss}
        stroke={shapeStroke.stroke}
        stroke-width={shapeStroke.width}
      />
    {:else if spec.shape === 'triangle-down'}
      <polygon
        points={invertedTrianglePoints(x, y, layout.radius)}
        fill={ghost ? 'var(--fill-accent-medium)' : shapeCss}
        stroke={shapeStroke.stroke}
        stroke-width={shapeStroke.width}
      />
    {:else if spec.shape === 'diamond'}
      <polygon
        points={diamondPoints(x, y, layout.radius)}
        fill={ghost ? 'var(--fill-accent-medium)' : shapeCss}
        stroke={shapeStroke.stroke}
        stroke-width={shapeStroke.width}
      />
    {:else if spec.shape === 'star'}
      <polygon
        points={starPoints(x, y, layout.radius)}
        fill={ghost ? 'var(--fill-accent-medium)' : shapeCss}
        stroke={shapeStroke.stroke}
        stroke-width={shapeStroke.width}
      />
    {:else if spec.shape === 'pentagon'}
      <polygon
        points={regularPolygonPoints(x, y, layout.radius, 5)}
        fill={ghost ? 'var(--fill-accent-medium)' : shapeCss}
        stroke={shapeStroke.stroke}
        stroke-width={shapeStroke.width}
      />
    {:else if spec.shape === 'hexagon'}
      <polygon
        points={regularPolygonPoints(x, y, layout.radius, 6)}
        fill={ghost ? 'var(--fill-accent-medium)' : shapeCss}
        stroke={shapeStroke.stroke}
        stroke-width={shapeStroke.width}
      />
    {/if}
    {#if spec.symbol}
      <text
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
    {/if}
  </g>
{/if}
