<script lang="ts">
  import RinkGlyphMarker from '../../lib/components/studio/RinkGlyphMarker.svelte'
  import type { GlyphSpec } from '../../lib/studio/glyphRegistry'
  import { RINKSIDE_GLYPH_SCALE, RINKSIDE_GLYPH_UI_SCALE } from '../rinksideGlyphs'

  interface Props {
    spec: GlyphSpec
    recessive?: boolean
  }

  let { spec, recessive = false }: Props = $props()

  const cx = 12
  const cy = 12
</script>

<svg class="seq-glyph" class:recessive viewBox="0 0 24 24" aria-hidden="true">
  <RinkGlyphMarker
    {spec}
    x={cx}
    y={cy}
    scale={RINKSIDE_GLYPH_SCALE}
    uiScale={RINKSIDE_GLYPH_UI_SCALE}
    glow={false}
    outline={false}
    selected={false}
  />
</svg>

<style>
  .seq-glyph {
    flex: 0 0 1.5rem;
    width: 1.5rem;
    height: 1.5rem;
    display: block;
  }
  .seq-glyph.recessive {
    opacity: 0.55;
  }
</style>
