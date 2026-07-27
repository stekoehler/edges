<script lang="ts">
  import { parseDecimalInput } from '../../studio/formatNumber'
  import { snapDecimal } from '../../studio/decimalStep'

  interface Props {
    value?: number | null
    min?: number
    max?: number
    step?: number
    format?: (value: number) => string
    readonly?: boolean
    editable?: boolean
    emptyLabel?: string
    ariaLabel?: string
    title?: string
    onChange?: (value: number) => void
    onManualChange?: (value: number) => void
    onClear?: () => void
    parseInput?: (raw: string) => number | null
  }

  let {
    value = 0,
    min = 0,
    max = 999,
    step = 0.1,
    format = (n) => String(n),
    readonly = false,
    editable = false,
    emptyLabel = '—',
    ariaLabel = 'Adjust value',
    title = '',
    onChange,
    onManualChange,
    onClear,
    parseInput = parseDecimalInput,
  }: Props = $props()

  const hasValue = $derived(value != null && Number.isFinite(value))
  const numeric = $derived(hasValue ? value! : min)
  const snapped = $derived(snapDecimal(numeric, step, min, max))
  const display = $derived(
    hasValue ? format(editable ? value! : snapped) : emptyLabel,
  )
  const atMin = $derived(!hasValue || (editable ? value! : snapped) <= min)
  const atMax = $derived(hasValue && (editable ? value! : snapped) >= max)

  let editing = $state(false)
  let draft = $state('')

  $effect(() => {
    if (!editing) draft = display
  })

  function stepBy(delta: number) {
    if (readonly || !onChange) return
    if (!hasValue) {
      if (delta > 0) onChange(snapDecimal(min, step, min, max))
      return
    }
    const next = numeric + delta * step
    if (next < min && onClear) {
      onClear()
      return
    }
    onChange(snapDecimal(next, step, min, max))
  }

  function beginEdit() {
    if (readonly || !editable) return
    editing = true
    draft = display
  }

  function commitEdit() {
    if (!editing) return
    editing = false
    const trimmed = draft.trim()
    if (trimmed === '' || trimmed === emptyLabel) {
      onClear?.()
      return
    }
    const parsed = parseInput(draft)
    if (parsed != null) {
      if (onManualChange) onManualChange(snapDecimal(parsed, step, min, max))
      else if (onChange) onChange(snapDecimal(parsed, step, min, max))
    } else {
      draft = display
    }
  }

  function onInputKeydown(e: KeyboardEvent) {
    if (e.key === 'Enter') {
      e.preventDefault()
      ;(e.currentTarget as HTMLInputElement).blur()
    } else if (e.key === 'Escape') {
      e.preventDefault()
      draft = display
      editing = false
      ;(e.currentTarget as HTMLInputElement).blur()
    }
  }
</script>

<div class="decimal-stepper" class:editable {title}>
  <button
    type="button"
    class="step"
    disabled={readonly || atMin}
    aria-label="Decrease {ariaLabel}"
    onclick={() => stepBy(-1)}
  >
    −
  </button>
  {#if editable && !readonly}
    <input
      class="value-input data"
      type="text"
      inputmode="decimal"
      aria-label={ariaLabel}
      value={editing ? draft : display}
      onfocus={beginEdit}
      oninput={(e) => {
        editing = true
        draft = (e.currentTarget as HTMLInputElement).value
      }}
      onblur={commitEdit}
      onkeydown={onInputKeydown}
    />
  {:else}
    <span class="value data" class:empty={!hasValue}>{display}</span>
  {/if}
  <button
    type="button"
    class="step"
    disabled={readonly || atMax}
    aria-label="Increase {ariaLabel}"
    onclick={() => stepBy(1)}
  >
    +
  </button>
</div>

<style>
  .decimal-stepper {
    display: flex;
    align-items: center;
    gap: 2px;
    min-width: 0;
    width: 100%;
    height: var(--control-height-input);
    border: 1px solid var(--border-frost);
    background: var(--surface-input-muted);
    border-radius: var(--control-radius);
    padding: 0 2px;
  }
  .step {
    flex: 0 0 auto;
    width: 18px;
    height: calc(var(--control-height-input) - 4px);
    padding: 0;
    border: none;
    border-radius: var(--control-radius-inner);
    background: transparent;
    color: var(--edge);
    font-size: var(--type-md-plus);
    line-height: 1;
    cursor: pointer;
    font-family: inherit;
  }
  .step:hover:not(:disabled) {
    background: var(--hover-accent);
    color: var(--ink);
  }
  .step:disabled {
    opacity: 0.35;
    cursor: default;
  }
  .value {
    flex: 1 1 auto;
    min-width: 0;
    text-align: center;
    font-size: var(--type-sm);
    font-weight: 500;
    color: var(--ink);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .value.empty {
    color: var(--edge);
    font-weight: 400;
  }
  .value-input {
    flex: 1 1 auto;
    min-width: 0;
    width: 0;
    border: none;
    background: transparent;
    text-align: center;
    font-size: var(--type-sm);
    font-weight: 500;
    color: var(--ink);
    padding: 0;
    font-family: inherit;
  }
  .value-input:focus {
    outline: none;
  }
  .value-input:focus-visible {
    outline: none;
  }
  .decimal-stepper.editable:focus-within {
    border-color: var(--active-accent-border);
    box-shadow: var(--focus-accent-ring);
  }
  .decimal-stepper.editable:focus-within:has(:focus-visible) {
    box-shadow: var(--focus-ring-strong);
  }
</style>
