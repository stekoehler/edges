<script lang="ts">
  import { tick } from 'svelte'
  import GlyphContainerShapeGraphic from '../studio/GlyphContainerShapeGraphic.svelte'
  import {
    glyphShapePickerOptions,
    type GlyphContainerShape,
  } from '../../studio/glyphRegistry'
  import { glyphLayoutMetrics } from '../../studio/glyphs'
  import { fitDropdownBelowTrigger } from '../../studio/menuPosition'
  import { portal } from '../../studio/portalAction'

  interface Props {
    value: GlyphContainerShape
    ariaLabel: string
    class?: string
    onchange: (shape: GlyphContainerShape) => void
  }

  let { value, ariaLabel, class: className = '', onchange }: Props = $props()

  let open = $state(false)
  let rootEl: HTMLDivElement | undefined = $state()
  let triggerEl: HTMLButtonElement | undefined = $state()
  let panelEl: HTMLDivElement | undefined = $state()
  let menuPos = $state({ left: 0, top: 0 })

  const options = $derived(glyphShapePickerOptions(value))
  const currentLabel = $derived(options.find((o) => o.id === value)?.label ?? 'Shape')
  const previewLayout = $derived(glyphLayoutMetrics(false, 1, 1))

  function toggle() {
    open = !open
  }

  function close() {
    open = false
  }

  function containsTarget(target: Node | null): boolean {
    if (!target) return false
    return Boolean(rootEl?.contains(target) || panelEl?.contains(target))
  }

  function onDocPointerDown(e: PointerEvent) {
    if (!open) return
    if (!containsTarget(e.target as Node)) close()
  }

  function onDocKey(e: KeyboardEvent) {
    if (e.key === 'Escape' && open) {
      e.stopPropagation()
      close()
    }
  }

  function pick(shape: GlyphContainerShape) {
    onchange(shape)
    close()
  }

  function syncMenuPos() {
    if (!open || !triggerEl || !panelEl) return
    menuPos = fitDropdownBelowTrigger(triggerEl, panelEl)
  }

  $effect(() => {
    if (!open) return
    let cancelled = false
    void (async () => {
      await tick()
      if (cancelled) return
      syncMenuPos()
    })()
    const onLayout = () => syncMenuPos()
    window.addEventListener('resize', onLayout)
    window.addEventListener('scroll', onLayout, true)
    return () => {
      cancelled = true
      window.removeEventListener('resize', onLayout)
      window.removeEventListener('scroll', onLayout, true)
    }
  })
</script>

<svelte:window onpointerdown={onDocPointerDown} onkeydown={onDocKey} />

<div class="glyph-shape-select {className}" bind:this={rootEl}>
  <button
    type="button"
    class="glyph-shape-trigger"
    class:open
    bind:this={triggerEl}
    aria-haspopup="listbox"
    aria-expanded={open}
    aria-label={ariaLabel}
    onclick={toggle}
  >
    <span class="glyph-shape-thumb" aria-hidden="true">
      <svg viewBox="0 0 24 24" class="thumb-svg">
        {#if value === 'none'}
          <text x="12" y="13" text-anchor="middle" font-size="11" fill="var(--edge)">—</text>
        {:else}
          <GlyphContainerShapeGraphic
            shape={value}
            cx={12}
            cy={12}
            layout={{ radius: previewLayout.radius, squareHalf: previewLayout.squareHalf }}
            fill="var(--ink)"
            shapeStroke={{ stroke: 'none', width: 0 }}
            preview
          />
        {/if}
      </svg>
    </span>
    <span class="glyph-shape-label">{currentLabel}</span>
    <span class="caret" aria-hidden="true">▾</span>
  </button>
  {#if open}
    <div
      bind:this={panelEl}
      use:portal
      class="glyph-shape-panel overlay-shell overlay-shell--dropdown material-shell-overlay"
      data-surface="overlay"
      role="listbox"
      aria-label={ariaLabel}
      style:left="{menuPos.left}px"
      style:top="{menuPos.top}px"
      onpointerdown={(e) => e.stopPropagation()}
    >
      <div class="glyph-shape-grid">
        {#each options as option (option.id)}
          <button
            type="button"
            class="glyph-shape-option"
            class:selected={option.id === value}
            role="option"
            aria-selected={option.id === value}
            aria-label={option.label}
            title={option.label}
            onclick={() => pick(option.id)}
          >
            <svg viewBox="0 0 24 24" class="option-svg">
              {#if option.id === 'none'}
                <text x="12" y="13" text-anchor="middle" font-size="10" fill="var(--edge)">—</text>
              {:else}
                <GlyphContainerShapeGraphic
                  shape={option.id}
                  cx={12}
                  cy={12}
                  layout={{ radius: previewLayout.radius, squareHalf: previewLayout.squareHalf }}
                  fill="var(--ink)"
                  shapeStroke={{ stroke: 'none', width: 0 }}
                  preview
                />
              {/if}
            </svg>
          </button>
        {/each}
      </div>
    </div>
  {/if}
</div>

<style>
  .glyph-shape-select {
    position: relative;
    min-width: 0;
    width: 100%;
  }

  .glyph-shape-trigger {
    box-sizing: border-box;
    display: flex;
    align-items: center;
    gap: 6px;
    width: 100%;
    min-width: 0;
    height: var(--control-height-input);
    padding: 0 8px;
    border: 1px solid var(--border-frost);
    background: var(--surface-pane-muted);
    border-radius: var(--control-radius);
    font-family: inherit;
    color: var(--ink);
    cursor: pointer;
    text-align: left;
  }

  .glyph-shape-trigger:hover,
  .glyph-shape-trigger.open {
    border-color: var(--border-accent);
    background: var(--hover-accent-row);
  }

  .glyph-shape-thumb {
    flex: 0 0 18px;
    width: 18px;
    height: 18px;
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .thumb-svg,
  .option-svg {
    width: 18px;
    height: 18px;
    overflow: visible;
  }

  .glyph-shape-label {
    flex: 1 1 auto;
    min-width: 0;
    font-size: var(--type-sm);
    line-height: 1.2;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .caret {
    flex: 0 0 auto;
    font-size: var(--type-caption);
    opacity: 0.75;
  }

  .glyph-shape-panel {
    position: fixed;
    z-index: 5000;
    left: 0;
    top: 0;
    padding: 8px;
    min-width: 220px;
    max-width: min(320px, calc(100vw - 16px));
  }

  .glyph-shape-grid {
    display: grid;
    grid-template-columns: repeat(6, 1fr);
    gap: 4px;
  }

  .glyph-shape-option {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 100%;
    aspect-ratio: 1;
    border: 1px solid var(--border-frost-medium);
    border-radius: var(--control-radius);
    background: var(--surface-pane-muted);
    padding: 4px;
    cursor: pointer;
  }

  .glyph-shape-option:hover {
    border-color: var(--border-accent);
    background: var(--hover-accent-row);
  }

  .glyph-shape-option.selected {
    border-color: var(--accent);
    box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--accent) 45%, transparent);
  }
</style>
