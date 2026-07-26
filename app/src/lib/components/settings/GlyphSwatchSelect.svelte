<script lang="ts">
  import {
    GLYPH_SWATCHES,
    glyphSwatchCssVar,
    type GlyphOutlineSelection,
    type GlyphSwatchId,
  } from '../../studio/glyphRegistry'

  interface Props {
    value: GlyphSwatchId | GlyphOutlineSelection
    ariaLabel: string
    id?: string
    class?: string
    includeNone?: boolean
    onchange: (value: GlyphSwatchId | GlyphOutlineSelection) => void
  }

  let {
    value,
    ariaLabel,
    id,
    class: className = '',
    includeNone = false,
    onchange,
  }: Props = $props()

  const swatchCss = $derived(
    value === 'none' ? 'transparent' : glyphSwatchCssVar(value as GlyphSwatchId),
  )
</script>

<div class="glyph-swatch-select {className}" style:--glyph-swatch={swatchCss}>
  <span class="glyph-swatch-chip" aria-hidden="true"></span>
  <select
    class="ui-select glyph-swatch-control"
    {id}
    {value}
    aria-label={ariaLabel}
    onchange={(e) =>
      onchange((e.currentTarget as HTMLSelectElement).value as GlyphSwatchId | GlyphOutlineSelection)}
  >
    {#if includeNone}
      <option value="none">None</option>
    {/if}
    {#each GLYPH_SWATCHES as swatch (swatch.id)}
      <option value={swatch.id}>{swatch.label}</option>
    {/each}
  </select>
</div>

<style>
  .glyph-swatch-select {
    position: relative;
    display: block;
    min-width: 0;
    width: 100%;
  }

  .glyph-swatch-chip {
    position: absolute;
    left: 7px;
    top: 50%;
    width: 10px;
    height: 10px;
    margin-top: -5px;
    border-radius: 2px;
    background: var(--glyph-swatch);
    border: 1px solid var(--border-frost-medium);
    pointer-events: none;
    z-index: 1;
  }

  .glyph-swatch-control {
    width: 100%;
    min-width: 0;
    padding-left: 22px;
  }
</style>
