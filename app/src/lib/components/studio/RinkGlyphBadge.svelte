<script lang="ts">
  import { GLYPH_BADGE_R, GLYPH_NUDGE } from '../../studio/glyphs'

  interface Props {
    x: number
    y: number
    glyph: string
    r?: number
    selected?: boolean
    badgeFill?: string
    glyphFill?: string
    ringColor?: string
    interactive?: boolean
    fontSize?: number
    class?: string
  }

  let {
    x,
    y,
    glyph,
    r = GLYPH_BADGE_R,
    selected = false,
    badgeFill = 'var(--surface-popover)',
    glyphFill = 'var(--ink)',
    ringColor,
    interactive = false,
    fontSize,
    class: className = '',
  }: Props = $props()

  const nudge = $derived(GLYPH_NUDGE[glyph] ?? { dx: 0, dy: 0 })
  const size = $derived(fontSize ?? nudge.size ?? 11)
  const stroke = $derived(selected ? 'var(--ink)' : (ringColor ?? 'var(--ring-slate)'))
</script>

<g class="glyph-badge {className}" class:selected class:interactive={interactive}>
  <circle
    cx={x}
    cy={y}
    {r}
    fill={badgeFill}
    stroke={stroke}
    stroke-width={selected ? 1.9 : 1.35}
  />
  <text
    x={x + nudge.dx}
    y={y + nudge.dy}
    text-anchor="middle"
    dominant-baseline="central"
    font-size={size}
    font-weight="700"
    fill={selected ? 'var(--ink)' : glyphFill}
    font-family="'Nunito Sans', 'Segoe UI Symbol', system-ui, sans-serif"
  >{glyph}</text>
</g>

<style>
  .glyph-badge.interactive {
    cursor: grab;
  }
  .glyph-badge.selected circle {
    filter: drop-shadow(0 0 4px rgba(var(--ink-rgb), 0.35));
  }
</style>
