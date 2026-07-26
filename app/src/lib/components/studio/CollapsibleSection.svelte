<script lang="ts">
  import type { Snippet } from 'svelte'

  interface Props {
    title: string
    expanded?: boolean
    badge?: string
    badgeTone?: 'ok' | 'warn' | 'neutral'
    headerActions?: Snippet
    children: Snippet
  }

  let {
    title,
    expanded = false,
    badge,
    badgeTone = 'neutral',
    headerActions,
    children,
  }: Props = $props()

  let open = $state(false)

  $effect(() => {
    open = expanded
  })
</script>

<section class="collapse-section">
  <div class="collapse-head">
    <button
      type="button"
      class="collapse-toggle"
      aria-expanded={open}
      onclick={() => (open = !open)}
    >
      <span class="collapse-title">{title}</span>
    </button>
    {#if headerActions}
      <div class="collapse-actions">
        {@render headerActions()}
      </div>
    {/if}
    {#if badge !== undefined}
      <span class="badge {badgeTone}" class:inactive={!badge} aria-hidden={!badge}>{badge || 'custom'}</span>
    {/if}
    <button
      type="button"
      class="collapse-chevron"
      aria-label={open ? 'Collapse section' : 'Expand section'}
      aria-expanded={open}
      onclick={() => (open = !open)}
    >
      {open ? '▾' : '▸'}
    </button>
  </div>
  {#if open}
    <div class="collapse-body">
      {@render children()}
    </div>
  {/if}
</section>

<style>
  .collapse-section {
    border-top: 1px solid var(--border-frost-medium);
    min-width: 0;
  }
  .collapse-head {
    display: flex;
    align-items: center;
    gap: 8px;
    width: 100%;
    padding: 4px 8px 4px 12px;
    background: var(--surface-pane-faint);
  }
  .collapse-head:hover {
    background: var(--surface-accent-faint);
  }
  .collapse-toggle {
    flex: 1;
    min-width: 0;
    display: flex;
    align-items: center;
    padding: 3px 0;
    border: none;
    background: transparent;
    cursor: pointer;
    text-align: left;
    font: inherit;
  }
  .collapse-title {
    font-size: var(--type-micro);
    letter-spacing: 1px;
    text-transform: uppercase;
    color: var(--edge);
    font-weight: 500;
  }
  .collapse-actions {
    display: flex;
    align-items: center;
    flex-shrink: 0;
  }
  .badge {
    font-size: var(--type-micro);
    letter-spacing: 0.5px;
    padding: 2px 6px;
    border-radius: var(--control-radius-inner);
    text-transform: uppercase;
    flex-shrink: 0;
  }
  .badge.inactive {
    visibility: hidden;
  }
  .badge.ok {
    color: var(--status-success-text);
    background: var(--surface-success);
  }
  .badge.warn {
    color: var(--status-error);
    background: var(--surface-error);
    font-weight: 600;
  }
  .badge.neutral {
    color: var(--edge);
    background: var(--surface-neutral-strong);
  }
  .collapse-chevron {
    flex-shrink: 0;
    width: 20px;
    height: 20px;
    padding: 0;
    border: none;
    background: transparent;
    font-size: var(--type-sm);
    color: var(--edge);
    cursor: pointer;
    display: inline-flex;
    align-items: center;
    justify-content: center;
  }
  .collapse-body {
    padding: 8px 12px 10px;
    min-width: 0;
    overflow-x: hidden;
  }
</style>
