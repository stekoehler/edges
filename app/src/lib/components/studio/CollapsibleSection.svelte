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
    {#if badge}
      <span class="badge {badgeTone}">{badge}</span>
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
    border-top: 1px solid rgba(185, 215, 234, 0.45);
    min-width: 0;
  }
  .collapse-head {
    display: flex;
    align-items: center;
    gap: 8px;
    width: 100%;
    padding: 7px 12px;
    border: none;
    background: rgba(255, 255, 255, 0.2);
    cursor: pointer;
    text-align: left;
  }
  .collapse-head:hover {
    background: rgba(118, 159, 205, 0.1);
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
    border-radius: 3px;
    text-transform: uppercase;
  }
  .badge.ok {
    color: var(--status-success-text);
    background: rgba(45, 122, 79, 0.12);
  }
  .badge.warn {
    color: var(--fail, #b33);
    background: rgba(180, 60, 60, 0.1);
    font-weight: 600;
  }
  .badge.neutral {
    color: var(--edge);
    background: rgba(90, 107, 138, 0.1);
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
