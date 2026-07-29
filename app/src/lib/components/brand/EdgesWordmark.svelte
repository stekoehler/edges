<script lang="ts">
  import { studioTheme } from '../../studio/studioTheme'

  /** Handwritten EDGES wordmark — `/brand/edges-wordmark-*.png`. */
  interface Props {
    /** Override height (px). Default: `--topbar-brand-height` when set, else control row height. */
    height?: number
    class?: string
  }

  let { height, class: className = '' }: Props = $props()

  const WORDMARK_INK = '/brand/edges-wordmark-ink.png'
  const WORDMARK_WHITE = '/brand/edges-wordmark-white-thin.png'
  /** Source aspect ratio (1000×280 tight crop). */
  const WORDMARK_ASPECT = 1000 / 280

  const src = $derived($studioTheme.prefs.mode === 'dark' ? WORDMARK_WHITE : WORDMARK_INK)
  const renderedHeight = $derived(height ?? null)
  const renderedWidth = $derived(
    renderedHeight != null ? Math.round(renderedHeight * WORDMARK_ASPECT) : null,
  )
</script>

<img
  src={src}
  alt="EDGES"
  class={['edges-wordmark', className]}
  style:height={renderedHeight != null ? `${renderedHeight}px` : undefined}
  style:width={renderedWidth != null ? `${renderedWidth}px` : undefined}
  width={renderedWidth ?? undefined}
  height={renderedHeight ?? undefined}
  decoding="async"
/>

<style>
  .edges-wordmark {
    display: block;
    flex-shrink: 0;
    object-fit: contain;
    height: var(--topbar-brand-height, var(--control-height-button));
    width: auto;
    aspect-ratio: 1000 / 280;
  }
</style>
