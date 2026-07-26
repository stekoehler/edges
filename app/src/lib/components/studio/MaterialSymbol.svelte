<script lang="ts">
  import {
    MATERIAL_SYMBOL_PATHS,
    MATERIAL_SYMBOL_VIEW_BOX,
    type MaterialSymbolName,
  } from '../../studio/materialSymbols'

  interface Props {
    name: MaterialSymbolName
    size?: number
    title?: string
  }

  let { name, size = 18, title }: Props = $props()
</script>

<svg
  class="material-symbol"
  width={size}
  height={size}
  viewBox={MATERIAL_SYMBOL_VIEW_BOX}
  fill="currentColor"
  aria-hidden={title ? undefined : 'true'}
  role={title ? 'img' : undefined}
>
  {#if title}
    <title>{title}</title>
  {/if}
  <path class="material-symbol-path" d={MATERIAL_SYMBOL_PATHS[name]} />
</svg>

<style>
  .material-symbol {
    display: block;
    flex-shrink: 0;
    opacity: 0.74;
    transition: opacity 0.15s ease;
  }
  .material-symbol-path {
    /* Filled Material paths read heavy at full opacity — soften default weight. */
    fill-opacity: 0.92;
  }
  :where(button:hover:not(:disabled), button:focus-visible) > .material-symbol {
    opacity: 1;
  }
  :where(button:hover:not(:disabled), button:focus-visible) > .material-symbol .material-symbol-path {
    fill-opacity: 1;
  }
</style>
