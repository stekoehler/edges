<script lang="ts">
  import type { GlyphContainerShape } from '../../studio/glyphShapeCatalog'
  import {
    glyphShapeRenderPlan,
    glyphShapeUnitPathTransform,
    type GlyphShapeLayout,
    type GlyphShapeStroke,
  } from '../../studio/glyphShapeRender'

  interface Props {
    shape: GlyphContainerShape
    cx: number
    cy: number
    layout: GlyphShapeLayout
    fill: string
    shapeStroke: GlyphShapeStroke
    /** Preview mode uses fixed ink for Settings thumbnails. */
    preview?: boolean
  }

  let {
    shape,
    cx,
    cy,
    layout,
    fill,
    shapeStroke,
    preview = false,
  }: Props = $props()

  const plan = $derived(glyphShapeRenderPlan(shape, cx, cy, layout))
  const unitPath = $derived(glyphShapeUnitPathTransform(shape, cx, cy, layout))
</script>

{#if plan}
  {#each plan.layers as layer, index (index)}
    {@const filled = layer.filled !== false}
    {@const stroke = filled ? shapeStroke.stroke : shapeStroke.stroke === 'none' ? fill : shapeStroke.stroke}
    {@const strokeWidth = filled ? shapeStroke.width : Math.max(shapeStroke.width, preview ? 1.2 : 1.1)}
    {#if layer.primitive.kind === 'circle'}
      <circle
        cx={layer.primitive.cx}
        cy={layer.primitive.cy}
        r={layer.primitive.r}
        fill={filled ? fill : 'none'}
        stroke={stroke}
        stroke-width={strokeWidth}
      />
    {:else if layer.primitive.kind === 'rect'}
      <rect
        x={layer.primitive.x}
        y={layer.primitive.y}
        width={layer.primitive.width}
        height={layer.primitive.height}
        rx={layer.primitive.rx}
        fill={filled ? fill : 'none'}
        stroke={stroke}
        stroke-width={strokeWidth}
      />
    {:else if layer.primitive.kind === 'polygon'}
      <polygon
        points={layer.primitive.points}
        fill={filled ? fill : 'none'}
        stroke={stroke}
        stroke-width={strokeWidth}
      />
    {:else if layer.primitive.kind === 'path'}
      <path
        d={layer.primitive.d}
        fill={filled ? fill : 'none'}
        fill-rule={layer.primitive.fillRule ?? 'nonzero'}
        stroke={stroke}
        stroke-width={strokeWidth}
        stroke-linejoin="round"
      />
    {/if}
  {/each}
{:else if unitPath}
  <g transform={unitPath.transform}>
    <path
      d={unitPath.d}
      fill={fill}
      stroke={shapeStroke.stroke}
      stroke-width={shapeStroke.width}
      stroke-linejoin="round"
      stroke-linecap="round"
    />
  </g>
{/if}
