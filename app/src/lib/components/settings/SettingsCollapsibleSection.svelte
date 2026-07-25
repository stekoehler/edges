<script lang="ts">
  import type { Snippet } from 'svelte'

  import './settingsForm.css'

  interface Props {
    title: string
    /** Initial open state on mount; re-applied when resetKey changes. */
    defaultExpanded?: boolean
    /** When this changes (e.g. selected profile id), defaultExpanded is re-applied. */
    resetKey?: string
    /** Shown after the title — e.g. rule count or summary. */
    badge?: string
    /** Subsection under a parent collapsible (Mandatory / Block under Jumps). */
    nested?: boolean
    children: Snippet
  }

  let {
    title,
    defaultExpanded = false,
    resetKey,
    badge,
    nested = false,
    children,
  }: Props = $props()

  let open = $state(false)
  let appliedSyncToken = $state('')

  $effect(() => {
    const token = resetKey === undefined ? `:${defaultExpanded}` : `${resetKey}:${defaultExpanded}`
    if (token !== appliedSyncToken) {
      appliedSyncToken = token
      open = defaultExpanded
    }
  })
</script>

<section class="settings-section settings-collapsible" class:settings-collapsible--nested={nested}>
  <button
    type="button"
    class="settings-collapsible-trigger"
    aria-expanded={open}
    onclick={() => (open = !open)}
  >
    <span class="settings-section-header settings-collapsible-title">{title}</span>
    {#if badge}
      <span class="settings-collapsible-badge">{badge}</span>
    {/if}
    <span class="settings-collapsible-chevron" aria-hidden="true">{open ? '▾' : '▸'}</span>
  </button>
  {#if open}
    <div class="settings-section-body settings-section-body--stack settings-collapsible-body">
      {@render children()}
    </div>
  {/if}
</section>
