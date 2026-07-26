<script lang="ts">
  import { glyphSymbolPickerOptions } from '../../studio/glyphs'

  interface Props {
    value?: string
    ariaLabel: string
    class?: string
    onchange: (symbol: string | undefined) => void
  }

  let { value = '', ariaLabel, class: className = '', onchange }: Props = $props()

  const options = $derived(glyphSymbolPickerOptions(value || undefined))
  const selected = $derived(value ?? '')
  const previewSymbol = $derived(selected)
</script>

<div class="glyph-symbol-select {className}">
  {#if previewSymbol}
    <span class="glyph-symbol-preview" aria-hidden="true">{previewSymbol}</span>
  {/if}
  <select
    class="ui-select glyph-symbol-control"
    class:has-preview={Boolean(previewSymbol)}
    value={selected}
    aria-label={ariaLabel}
    onchange={(e) => {
      const next = (e.currentTarget as HTMLSelectElement).value
      onchange(next ? next : undefined)
    }}
  >
    <option value="">None</option>
    {#each options as option (option.symbol)}
      <option value={option.symbol}>{option.symbol} {option.label}</option>
    {/each}
  </select>
</div>

<style>
  .glyph-symbol-select {
    position: relative;
    display: block;
    min-width: 0;
    width: 100%;
  }

  .glyph-symbol-preview {
    position: absolute;
    left: 8px;
    top: 50%;
    transform: translateY(-50%);
    font-size: var(--type-lg);
    line-height: 1;
    pointer-events: none;
    z-index: 1;
    font-family: 'Nunito Sans', 'Segoe UI Symbol', system-ui, sans-serif;
  }

  .glyph-symbol-control {
    width: 100%;
    min-width: 0;
  }

  .glyph-symbol-control.has-preview {
    padding-left: 26px;
  }
</style>
