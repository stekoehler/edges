<script lang="ts">
  import type { Snippet } from 'svelte'

  interface Props {
    title: string
    expanded?: boolean
    badge?: string
    badgeTone?: 'ok' | 'warn' | 'neutral'
    children: Snippet
  }

  let {
    title,
    expanded = false,
    badge,
    badgeTone = 'neutral',
    children,
  }: Props = $props()

  let open = $state(false)

  $effect(() => {
    open = expanded
  })
</script>

<section class="collapse-section">
  <button
    type="button"
    class="collapse-head"
    aria-expanded={open}
    onclick={() => (open = !open)}
  >
    <span class="collapse-title">{title}</span>
    {#if badge !== undefined}
      <span class="badge {badgeTone}" class:inactive={!badge} aria-hidden={!badge}>{badge || 'custom'}</span>
    {/if}
    <span class="chevron" class:open>{open ? '▾' : '▸'}</span>
  </button>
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
    padding: 7px 12px;
    border: none;
    background: var(--surface-pane-faint);
    cursor: pointer;
    text-align: left;
  }
  .collapse-head:hover {
    background: var(--surface-accent-faint);
  }
  .collapse-title {
    flex: 1;
    min-width: 0;
    font-size: 8px;
    letter-spacing: 1px;
    text-transform: uppercase;
    color: var(--edge);
    font-weight: 500;
  }
  .badge {
    font-size: 8px;
    letter-spacing: 0.5px;
    padding: 2px 6px;
    border-radius: var(--control-radius-inner);
    text-transform: uppercase;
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
  .chevron {
    font-size: 10px;
    color: var(--edge);
    width: 12px;
    text-align: center;
  }
  .collapse-body {
    padding: 0 12px 10px;
    min-width: 0;
    overflow-x: hidden;
  }
</style>
