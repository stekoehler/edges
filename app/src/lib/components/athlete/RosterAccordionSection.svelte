<script lang="ts">
  interface Props {
    title: string
    badge?: string
    open?: boolean
    children?: import('svelte').Snippet
  }

  let { title, badge, open = $bindable(true), children }: Props = $props()
</script>

<section class="acc">
  <button type="button" class="acc-head" aria-expanded={open} onclick={() => (open = !open)}>
    <span class="chev" class:open aria-hidden="true"></span>
    <span class="title">{title}</span>
    {#if badge}
      <span class="badge data">{badge}</span>
    {/if}
  </button>
  {#if open}
    <div class="acc-body">
      {@render children?.()}
    </div>
  {/if}
</section>

<style>
  .acc {
    border-bottom: 1px solid var(--border-frost-subtle);
    min-width: 0;
  }
  .acc-head {
    display: flex;
    align-items: center;
    gap: 8px;
    width: 100%;
    padding: 8px 0;
    border: none;
    background: transparent;
    cursor: pointer;
    text-align: left;
  }
  .chev {
    width: 0;
    height: 0;
    border-top: 4px solid transparent;
    border-bottom: 4px solid transparent;
    border-left: 5px solid var(--edge);
    transition: transform 0.15s ease;
    flex: 0 0 auto;
  }
  .chev.open {
    transform: rotate(90deg);
  }
  .title {
    flex: 1;
    min-width: 0;
    font-size: var(--type-micro);
    letter-spacing: 1px;
    text-transform: uppercase;
    color: var(--edge);
    font-weight: 500;
  }
  .badge {
    font-size: var(--type-micro);
    color: var(--edge);
    opacity: 0.85;
  }
  .acc-body {
    padding-bottom: 10px;
    min-width: 0;
    overflow-x: hidden;
  }
</style>
